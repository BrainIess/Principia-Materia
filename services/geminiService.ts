// Always use import {GoogleGenAI} from "@google/genai";
import { GoogleGenAI, Type } from "@google/genai";
import { ChemicalElement, MaterialStats, MissionRequirement } from '../types';
import { STRUCTURE_INFO } from '../constants';

// Use a named parameter for the API key initialization
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const materialSchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: "A creative, sci-fi name for the material." },
    tensileStrength: { type: Type.NUMBER, description: "0-100 rating of structural strength." },
    thermalResistance: { type: Type.NUMBER, description: "0-100 rating of heat resistance." },
    conductivity: { type: Type.NUMBER, description: "0-100 rating of electrical conductivity." },
    density: { type: Type.NUMBER, description: "0-100 rating of weight/mass." },
    corrosionResistance: { type: Type.NUMBER, description: "0-100 rating of chemical resistance." },
    description: { type: Type.STRING, description: "A scientific description of the material's properties and potential uses." },
    flaws: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of potential weaknesses (e.g., 'Brittle at low temps', 'Toxic')." 
    },
  },
  required: ["name", "tensileStrength", "thermalResistance", "conductivity", "density", "corrosionResistance", "description", "flaws"],
};

const simulationSchema = {
  type: Type.OBJECT,
  properties: {
    success: { type: Type.BOOLEAN, description: "Whether the material survived the mission environment AND met ALL specific stat requirements." },
    outcomeDescription: { type: Type.STRING, description: "A narrative description of what happened during the mission. If failed, explain specifically which requirement was not met." },
    damageReport: { type: Type.STRING, description: "Technical analysis of how the material held up or failed." }
  },
  required: ["success", "outcomeDescription", "damageReport"]
};

const cleanAndParseJson = (text: string): any => {
  try { return JSON.parse(text); } catch (e) {}
  let cleaned = text;
  cleaned = cleaned.replace(/```(?:json)?\s*([\s\S]*?)\s*```/g, '$1');
  const firstOpen = cleaned.indexOf('{');
  const firstArray = cleaned.indexOf('[');
  let startIndex = -1;
  if (firstOpen !== -1 && (firstArray === -1 || firstOpen < firstArray)) startIndex = firstOpen;
  else startIndex = firstArray;
  if (startIndex !== -1) {
    const lastClose = cleaned.lastIndexOf('}');
    const lastArray = cleaned.lastIndexOf(']');
    let endIndex = lastClose > lastArray ? lastClose : lastArray;
    if (endIndex > startIndex) cleaned = cleaned.substring(startIndex, endIndex + 1);
  }
  cleaned = cleaned.replace(/\/\/[^"']*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  cleaned = cleaned.replace(/,(\s*[}\]])/g, '$1');
  try { return JSON.parse(cleaned); } catch (e) {
    console.error("Failed to clean and parse JSON:", text);
    throw e;
  }
};

export const synthesizeMaterial = async (
  composition: { element: ChemicalElement; percentage: number }[], 
  structure: string,
  clearanceLevel: number
): Promise<any> => {
  const compString = composition.map(c => `${c.percentage}% ${c.element.name}`).join(', ');
  const structureEffect = STRUCTURE_INFO[structure]?.bonus || "Unknown effects";
  
  const techLevelDesc = [
    "Experimental/Crude (Max stats ~50)",
    "Industrial/Refined (Max stats ~65)",
    "Advanced/Aerospace (Max stats ~80)",
    "Exotic/Quantum (Max stats ~90)",
    "God-tier/Stellar (Max stats ~100)"
  ][clearanceLevel - 1] || "Basic";

  const prompt = `
    Design a sci-fi material.
    CURRENT TECH LEVEL: ${techLevelDesc} (Security Clearance Level ${clearanceLevel}).
    Composition: ${compString}.
    Structure Type: ${structure}.
    Structure Impact: ${structureEffect}.
    
    IMPORTANT CONSTRAINTS:
    - At Clearance Level 1, materials are basic. Stats should hover around 40-50 for good combinations.
    - If the user provides a logical alloy (e.g. Iron + Carbon for Steel), reward them with stats at the peak of the current tech level (up to 55).
    - As Level increases, the synthesis purity increases significantly.
    - Tier 1 elements (Iron, Carbon) have lower natural caps than Tier 5 elements (Antimatter).
    
    Return valid JSON matching the schema.
  `;

  try {
    // Using 'gemini-3-flash-preview' for text-based reasoning tasks as per guidelines
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: materialSchema,
      }
    });
    // response.text property directly returns string output
    return cleanAndParseJson(response.text);
  } catch (error) {
    console.error("Synthesis Error:", error);
    return {
      name: "Unstable Isotope",
      tensileStrength: 5, thermalResistance: 5, conductivity: 5, density: 50, corrosionResistance: 5,
      description: "Synthesis failed due to reactor instability.",
      flaws: ["Structural Failure"]
    };
  }
};

export const runSimulation = async (
  missionDesc: string,
  environment: string,
  requirements: MissionRequirement[],
  materialName: string,
  stats: MaterialStats
): Promise<any> => {
  const reqString = requirements.map(r => `${r.stat} > ${r.minValue}`).join(", ");
  const prompt = `
    Run a mission simulation for "${materialName}".
    Context: "${missionDesc}".
    Environment: ${environment}.
    Requirements: ${reqString}.
    Stats: STR ${stats.tensileStrength}, HEAT ${stats.thermalResistance}, COND ${stats.conductivity}, DENS ${stats.density}, CORR ${stats.corrosionResistance}.
    Strict evaluation: If any stat is lower than the required minValue, mission FAILS. 
    Return JSON.
  `;
  try {
    // Using 'gemini-3-flash-preview' for mission simulation task
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: simulationSchema,
      }
    });
    // Use response.text to extract output
    return cleanAndParseJson(response.text);
  } catch (error) {
    return { success: false, outcomeDescription: "Comms error.", damageReport: "N/A" };
  }
};