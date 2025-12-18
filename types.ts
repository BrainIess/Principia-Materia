export enum ElementCategory {
  STRUCTURAL = 'Structural',
  REACTANT = 'Reactant',
  CONDUCTOR = 'Conductor',
  INSTABLE = 'Instable',
  EXOTIC = 'Exotic',
}

export interface ChemicalElement {
  symbol: string;
  name: string;
  number: number;
  category: ElementCategory;
  description: string;
  tier: number; // 1 = Starter, 2 = Advanced, 3 = Exotic
}

export interface MaterialStats {
  tensileStrength: number; // 0-100
  thermalResistance: number; // 0-100
  conductivity: number; // 0-100
  density: number; // 0-100
  corrosionResistance: number; // 0-100
}

export interface VisualNode {
  x: number;
  y: number;
  elementSymbol: string;
  category: ElementCategory;
  size: number;
}

export interface VisualLink {
  source: number; // index in nodes array
  target: number; // index in nodes array
}

export interface MaterialVisualization {
  nodes: VisualNode[];
  links: VisualLink[];
}

export interface Material {
  id: string;
  name: string;
  composition: { element: ChemicalElement; percentage: number }[];
  structureType: string;
  stats: MaterialStats;
  description: string;
  flaws: string[];
  visualization: MaterialVisualization;
  grade?: string; // S, A, B, C, D, F
}

export interface MissionRequirement {
  stat: keyof MaterialStats;
  minValue: number;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  environment: string;
  requirements: MissionRequirement[]; // Array of requirements
  difficulty: 'Tier 1' | 'Tier 2' | 'Tier 3' | 'Tier 4' | 'Tier 5';
  status: 'PENDING' | 'SUCCESS' | 'FAILURE';
  outcome?: string;
  unlocksTier?: number; // If successful, player reaches this tier
  rewardText?: string;
}

export interface Achievement {
    id: string;
    title: string;
    description: string;
    icon: any; // Lucide icon component
    condition: (materials: Material[], missions: Mission[], clearance: number) => boolean;
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  WORKBENCH = 'WORKBENCH',
  DATABASE = 'DATABASE',
  MISSIONS = 'MISSIONS',
}