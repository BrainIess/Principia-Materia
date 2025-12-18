import { ChemicalElement, ElementCategory, Mission, MaterialStats, MissionRequirement, Achievement, Material } from './types';
import { Award, Zap, Beaker, Globe, Shield, Star, Crown, Flame, Atom, Crosshair, TrendingUp, Layers, Box, Cpu, Rocket, Droplets, FlaskConical, Radio, Binary, Sparkles } from 'lucide-react';

export const GRADE_COLORS = {
    S: 'border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.5)]',
    A: 'border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.5)]',
    B: 'border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]',
    C: 'border-cyan-500',
    D: 'border-gray-500',
    F: 'border-red-800 opacity-80'
};

export const getGrade = (stats: MaterialStats): string => {
    const score = stats.tensileStrength + stats.thermalResistance + stats.conductivity + stats.corrosionResistance;
    if (score >= 340) return 'S';
    if (score >= 280) return 'A';
    if (score >= 200) return 'B';
    if (score >= 140) return 'C';
    if (score >= 80) return 'D';
    return 'F';
};

export const ELEMENTS: ChemicalElement[] = [
  // TIER 1: BASIC (Lvl 1)
  { symbol: 'C', name: 'Raw Carbon', number: 6, category: ElementCategory.STRUCTURAL, description: 'Brittle, unrefined coal-grade carbon.', tier: 1 },
  { symbol: 'Fe', name: 'Scrap Iron', number: 26, category: ElementCategory.STRUCTURAL, description: 'Rusted, impure iron plating.', tier: 1 },
  { symbol: 'Al', name: 'Al-Scrap', number: 13, category: ElementCategory.STRUCTURAL, description: 'Salvaged aerospace aluminum.', tier: 1 },
  { symbol: 'H', name: 'Hydrogen Gas', number: 1, category: ElementCategory.REACTANT, description: 'Atmospheric hydrogen.', tier: 1 },

  // TIER 2: REFINED (Lvl 2)
  { symbol: 'Cu', name: 'Copper', number: 29, category: ElementCategory.CONDUCTOR, description: 'Standard industrial conductor.', tier: 2 },
  { symbol: 'Si', name: 'Silicon', number: 14, category: ElementCategory.CONDUCTOR, description: 'Refined semiconductor.', tier: 2 },
  { symbol: 'O', name: 'Oxygen', number: 8, category: ElementCategory.REACTANT, description: 'Industrial oxidizer.', tier: 2 },
  { symbol: 'Ti', name: 'Titanium', number: 22, category: ElementCategory.STRUCTURAL, description: 'Pure structural metal.', tier: 2 },

  // TIER 3: AEROSPACE (Lvl 3)
  { symbol: 'W', name: 'Tungsten', number: 74, category: ElementCategory.STRUCTURAL, description: 'Deep-core heat resistant alloy.', tier: 3 },
  { symbol: 'Au', name: 'Gold', number: 79, category: ElementCategory.CONDUCTOR, description: 'Ultra-pure conducting element.', tier: 3 },
  { symbol: 'F', name: 'Fluorine', number: 9, category: ElementCategory.REACTANT, description: 'Exotic chemical reactant.', tier: 3 },
  { symbol: 'U', name: 'Uranium', number: 92, category: ElementCategory.INSTABLE, description: 'Fissionable isotope.', tier: 3 },

  // TIER 4: QUANTUM (Lvl 4)
  { symbol: 'Pu', name: 'Plutonium', number: 94, category: ElementCategory.INSTABLE, description: 'Concentrated energy source.', tier: 4 },
  { symbol: 'Gr', name: 'Graphene', number: 6, category: ElementCategory.STRUCTURAL, description: 'Perfect lattice carbon.', tier: 4 },
  { symbol: 'Os', name: 'Osmium', number: 76, category: ElementCategory.STRUCTURAL, description: 'Ultra-dense matter.', tier: 4 },
  { symbol: 'Ne', name: 'Liquid Neon', number: 10, category: ElementCategory.REACTANT, description: 'Super-cooling fluid.', tier: 4 },
  { symbol: 'Ag', name: 'Refined Silver', number: 47, category: ElementCategory.CONDUCTOR, description: 'Peak conductivity.', tier: 4 },

  // TIER 5: STELLAR (Lvl 5)
  { symbol: 'Nt', name: 'Neutronium', number: 0, category: ElementCategory.EXOTIC, description: 'Degenerate star matter.', tier: 5 },
  { symbol: 'Ae', name: 'Aether', number: 999, category: ElementCategory.EXOTIC, description: 'Sub-space particle.', tier: 5 },
  { symbol: 'Am', name: 'Antimatter', number: -1, category: ElementCategory.INSTABLE, description: 'High-yield annihilation fuel.', tier: 5 },
  { symbol: 'Un', name: 'Unobtainium', number: 137, category: ElementCategory.CONDUCTOR, description: 'Perfect superconductor.', tier: 5 },
];

export const STRUCTURE_INFO: Record<string, { desc: string, bonus: string }> = {
    'Crystalline Lattice': { desc: "Ordered atomic structure minimizing chaos.", bonus: "High Strength, High Heat Res, Low Flexibility" },
    'Amorphous Glass': { desc: "Non-crystalline, disordered solid.", bonus: "High Corrosion Res, Brittle, Variable Density" },
    'Polymer Chain': { desc: "Long, repeating molecular chains.", bonus: "High Flexibility, Low Density, Low Heat Res" },
    'Nanotube Weave': { desc: "Cylindrical nanostructure matrix.", bonus: "Extreme Tensile Strength, Very Low Density" },
    'Metallic Foam': { desc: "Cellular structure with gas-filled pores.", bonus: "Ultra Low Density, High Shock Absorb, Low Strength" }
};

export const STRUCTURE_TYPES = Object.keys(STRUCTURE_INFO);

const generateAchievements = (): Achievement[] => {
    const list: Achievement[] = [];
    let idCounter = 1;
    const add = (title: string, desc: string, icon: any, cond: (m: Material[], mis: Mission[], c: number) => boolean) => {
        list.push({ id: `ach_${idCounter++}`, title, description: desc, icon, condition: cond });
    };

    // Progression
    [2, 3, 4, 5].forEach(level => {
        add(`Security Clearance ${level}`, `Unlock Clearance Level ${level}.`, Crown, (_m, _mis, c) => c >= level);
    });

    // Hidden Recipe Achievements (Hints)
    add('The Iron Age', 'Synthesize high-strength Steel (Iron + small Carbon content).', Shield, (m) => 
        m.some(x => x.composition.some(c => c.element.symbol === 'Fe' && c.percentage >= 80) && 
                    x.composition.some(c => c.element.symbol === 'C' && c.percentage >= 1 && c.percentage <= 20) &&
                    x.structureType === 'Crystalline Lattice' && x.stats.tensileStrength >= 50)
    );

    add('Bronze Modernity', 'Synthesize a high-performance Tin/Copper analog.', Droplets, (m) => 
        m.some(x => x.composition.some(c => c.element.symbol === 'Cu') && 
                    x.composition.some(c => c.element.symbol === 'Al'))
    );

    add('Silicon Valley', 'Created a material with over 90 Conductivity.', Zap, (m) => 
        m.some(x => x.stats.conductivity >= 90)
    );

    add('Heat Shield Alpha', 'Created a material with over 90 Thermal Resistance.', Flame, (m) => 
        m.some(x => x.stats.thermalResistance >= 90)
    );

    add('The Graphene Dream', 'Utilize Graphene in a Nanotube Weave.', Sparkles, (m) => 
        m.some(x => x.composition.some(c => c.element.symbol === 'Gr') && x.structureType === 'Nanotube Weave')
    );

    // Activity
    [1, 5, 10, 25].forEach(count => {
        add(`Field Veteran ${count}`, `Complete ${count} Missions successfully.`, Globe, (_m, mis, _c) => mis.filter(m => m.status === 'SUCCESS').length >= count);
    });

    add('Perfect Specimen', 'Synthesize an S-Grade Material.', Award, (m) => m.some(x => x.grade === 'S'));
    
    return list;
};

export const ACHIEVEMENTS = generateAchievements();

export const BASE_MISSIONS: Mission[] = [
  {
    id: 'm1',
    title: 'Operation: Bridge the Gap',
    description: 'Construct a bridge over Titan. The cryogenic methane requires high tensile strength (Min 50). Hint: Pure iron is too soft; it needs a structural additive in a crystalline lattice.',
    environment: 'Cryogenic Methane River (-180°C)',
    requirements: [{ stat: 'tensileStrength', minValue: 50 }],
    difficulty: 'Tier 1',
    status: 'PENDING',
    unlocksTier: 2,
    rewardText: 'Clearance Lvl 2 Access'
  },
  {
    id: 'm2',
    title: 'Project: Solar Shield',
    description: 'A heat shield for a stellar probe. Extreme thermal resistance needed (Min 65). Hint: Transition metals with high atomic weights are naturally more heat resistant.',
    environment: 'Solar Corona (3000°C)',
    requirements: [
        { stat: 'thermalResistance', minValue: 65 },
        { stat: 'tensileStrength', minValue: 35 }
    ],
    difficulty: 'Tier 2',
    status: 'PENDING',
    unlocksTier: 3,
    rewardText: 'Clearance Lvl 3 Access'
  }
];

const GEN_DATA = {
  prefixes: ['Directive', 'Initiative', 'Contract', 'Order'],
  names: ['Omega', 'Vanguard', 'Nebula', 'Pulse', 'Zenith'],
  suffixes: ['Fall', 'Gate', 'Core', 'Edge', 'Rise'],
  locations: [
    { name: 'Titan', env: 'Cryogenic Methane', flavor: 'Materials must not shatter in cold.' },
    { name: 'Venus', env: 'Acidic Atmosphere', flavor: 'The wind eats through everything.' },
    { name: 'Mars', env: 'Abrasive Dust', flavor: 'Silica particles erode structures.' },
    { name: 'Europa', env: 'High Pressure Hydro', flavor: 'Crushing depths.' }
  ],
  tasks: [
    { name: 'Rigging', focus: 'tensileStrength', desc: 'support structures' },
    { name: 'Lining', focus: 'thermalResistance', desc: 'heat-shielding' },
    { name: 'Circuitry', focus: 'conductivity', desc: 'wiring' },
    { name: 'Plating', focus: 'corrosionResistance', desc: 'armor' }
  ]
};

const generateMissions = (): Mission[] => {
    const missions: Mission[] = [...BASE_MISSIONS];
    for (let i = 0; i < 50; i++) {
        const loc = GEN_DATA.locations[Math.floor(Math.random() * GEN_DATA.locations.length)];
        const task = GEN_DATA.tasks[Math.floor(Math.random() * GEN_DATA.tasks.length)];
        const title = `${GEN_DATA.prefixes[Math.floor(Math.random()*4)]}: ${GEN_DATA.names[Math.floor(Math.random()*5)]}`;
        let diff: 'Tier 1' | 'Tier 2' | 'Tier 3' | 'Tier 4' | 'Tier 5' = 'Tier 1';
        let baseMin = 50;
        const r = Math.random();
        if (r > 0.9) { diff = 'Tier 5'; baseMin = 95; }
        else if (r > 0.7) { diff = 'Tier 4'; baseMin = 80; }
        else if (r > 0.4) { diff = 'Tier 3'; baseMin = 65; }
        else if (r > 0.2) { diff = 'Tier 2'; baseMin = 55; }
        missions.push({
            id: `gen_m_${i}`,
            title,
            description: `We need ${task.desc} for ${loc.name}. ${loc.flavor}`,
            environment: loc.env,
            requirements: [{ stat: task.focus as keyof MaterialStats, minValue: baseMin }],
            difficulty: diff,
            status: 'PENDING'
        });
    }
    return missions;
};

export const INITIAL_MISSIONS = generateMissions();
