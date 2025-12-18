import React, { useState, useMemo } from 'react';
import { Material, ChemicalElement } from '../types';
import { STRUCTURE_TYPES, GRADE_COLORS, ELEMENTS } from '../constants';
import { playSound } from '../utils/audio';
import { Search, Filter, Trash2, Hexagon, Circle, Link as LinkIcon, Grid, Box, Atom, ChevronDown, ChevronUp, BookOpen, FlaskConical, Lightbulb, Microscope, FlaskRound, Pipette, Activity, Beaker, Brain, Info } from 'lucide-react';

interface MaterialDatabaseProps {
  materials: Material[];
  onDelete: (id: string) => void;
}

const getStructureIcon = (structure: string, className: string) => {
   switch(structure) {
       case 'Crystalline Lattice': return <Hexagon className={className} />;
       case 'Amorphous Glass': return <Circle className={className} />;
       case 'Polymer Chain': return <LinkIcon className={className} />;
       case 'Nanotube Weave': return <Grid className={className} />;
       case 'Metallic Foam': return <Box className={className} />;
       default: return <Atom className={className} />;
   }
}

/**
 * Generates hints in the style of a scientist's internal monologue.
 */
const getScientistMonologue = (sym1: string, sym2: string, materials: Material[]) => {
    const key = [sym1, sym2].sort().join('-');
    const matches = materials.filter(m => {
        const symbols = m.composition.map(c => c.element.symbol);
        return symbols.includes(sym1) && symbols.includes(sym2);
    });

    if (matches.length === 0) return "Interaction data unknown. No record of this pairing in current archives.";

    const latest = matches[matches.length - 1];
    const s1Percent = latest.composition.find(c => c.element.symbol === sym1)?.percentage || 0;
    const s2Percent = latest.composition.find(c => c.element.symbol === sym2)?.percentage || 0;

    // Hardcoded special alloy hints
    if (key === 'C-Fe') {
        if (latest.stats.tensileStrength < 50) {
            return `I added ${s1Percent}% ${sym1} and ${s2Percent}% ${sym2}, but the strength is still lacking. Maybe less Carbon would allow the iron lattice to stabilize without becoming so brittle? Equilibrium is key.`;
        }
        return `Steel discovered. The Carbon-Iron ratio in the ${latest.structureType} is performing admirably. I wonder if adding a third element could push the thermal resistance further?`;
    }

    if (key === 'Al-Ti') {
        if (latest.stats.density > 20) {
            return `The Al-Ti mix is strong, but it's heavier than I expected. Perhaps if I lowered the Titanium concentration slightly, the Aluminum would dominate the weight profile?`;
        }
        return "The aerospace potential here is undeniable. Incredible strength-to-weight ratio. I should document this for high-gravity operations.";
    }

    if (key === 'Au-Cu') {
        if (latest.stats.conductivity < 80) {
            return `The Copper is carrying the charge, but the Gold isn't boosting conductivity as much as I hoped. Maybe a different lattice structure? Amorphous glass tends to trap electrons...`;
        }
        return "Exquisite conductivity. The Gold prevents oxidative decay while maintaining a high electron flow through the Copper base.";
    }

    // Generic fallback for any pairing
    const avgStats = (latest.stats.tensileStrength + latest.stats.thermalResistance + latest.stats.conductivity) / 3;
    if (avgStats < 40) {
        return `This ${sym1}-${sym2} combination feels... unstable. I used ${s1Percent}% ${sym1} and the result was mediocre. Maybe more ${sym1} would provide the molecular backbone needed?`;
    }

    return `Synthesizing ${sym1} with ${sym2} results in a peculiar hybrid. I've noted that at ${s1Percent}% concentration, it holds up fairly well, but there's definitely room for optimization in the ${latest.structureType} matrix.`;
}

const StructureVisualizer: React.FC<{ data: any }> = ({ data }) => {
    if(!data) return <div className="h-32 bg-gray-950 flex items-center justify-center text-xs text-gray-700">No Visual Data</div>;
    return (
        <div className="w-full h-32 bg-gray-950 rounded-lg border border-gray-800 relative overflow-hidden flex items-center justify-center">
            <svg viewBox="0 0 200 200" className="w-full h-full p-2">
                {data.links.map((link: any, i: number) => {
                    const source = data.nodes[link.source];
                    const target = data.nodes[link.target];
                    if (!source || !target) return null;
                    return (
                        <line key={i} x1={source.x} y1={source.y} x2={target.x} y2={target.y} stroke="#374151" strokeWidth="1" />
                    );
                })}
                {data.nodes.map((node: any, i: number) => {
                     const fill = node.category === 'Structural' ? '#22d3ee' :
                        node.category === 'Reactant' ? '#ef4444' :
                        node.category === 'Conductor' ? '#facc15' :
                        node.category === 'Instable' ? '#a855f7' : '#e5e7eb';
                    return (
                        <circle key={i} cx={node.x} cy={node.y} r={node.size} fill={fill} />
                    );
                })}
            </svg>
        </div>
    )
}

const StatBar = ({ label, value, colorClass }: { label: string, value: number, colorClass: string }) => (
  <div className="flex items-center gap-2 text-xs font-mono mb-1">
    <span className="w-12 text-gray-500">{label}</span>
    <div className="flex-1 h-1 bg-gray-800 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${colorClass}`} style={{ width: `${value}%` }}></div>
    </div>
    <span className="w-6 text-right text-gray-400">{value}</span>
  </div>
);

const MaterialDatabase: React.FC<MaterialDatabaseProps> = ({ materials, onDelete }) => {
  const [activeTab, setActiveTab] = useState<'STORAGE' | 'RESEARCH'>('STORAGE');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterElement, setFilterElement] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredMaterials = useMemo(() => {
    let result = [...materials];
    if (searchTerm) result = result.filter(m => m.name.toLowerCase().includes(searchTerm.toLowerCase()));
    if (filterElement && activeTab === 'STORAGE') {
        result = result.filter(m => m.composition.some(c => c.element.symbol === filterElement));
    }
    return result;
  }, [materials, searchTerm, filterElement, activeTab]);

  // Generate pairing discovery data - Only show what the user has discovered
  const discoveredPairs = useMemo(() => {
    const pairs: { e1: ChemicalElement, e2: ChemicalElement, key: string }[] = [];
    const seen = new Set<string>();

    materials.forEach(mat => {
        const symbols = mat.composition.map(c => c.element.symbol).sort();
        for (let i = 0; i < symbols.length; i++) {
            for (let j = i + 1; j < symbols.length; j++) {
                const key = `${symbols[i]}-${symbols[j]}`;
                if (!seen.has(key)) {
                    const e1 = ELEMENTS.find(e => e.symbol === symbols[i])!;
                    const e2 = ELEMENTS.find(e => e.symbol === symbols[j])!;
                    if (e1 && e2) {
                        pairs.push({ e1, e2, key });
                        seen.add(key);
                    }
                }
            }
        }
    });

    // Filter by element if requested
    if (filterElement) {
        return pairs.filter(p => p.e1.symbol === filterElement || p.e2.symbol === filterElement);
    }

    return pairs;
  }, [materials, filterElement]);

  return (
    <div className="p-6 md:p-8 min-h-full flex flex-col animate-fade-in max-w-7xl mx-auto overflow-y-auto pb-40">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4 border-b border-gray-900 pb-6">
        <div>
          <h1 className="text-3xl font-black text-white mb-2 flex items-center gap-3 italic uppercase tracking-tighter">
            <Microscope className="text-cyan-500" /> Molecular Library
          </h1>
          <div className="flex gap-2 mt-4">
            <button 
                onClick={() => { playSound.click(); setActiveTab('STORAGE'); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'STORAGE' ? 'bg-cyan-900/40 text-cyan-400 border border-cyan-800' : 'text-gray-500 hover:text-gray-300'}`}
            >
                <Grid className="w-3 h-3" /> Materials
            </button>
            <button 
                onClick={() => { playSound.click(); setActiveTab('RESEARCH'); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'RESEARCH' ? 'bg-purple-900/40 text-purple-400 border border-purple-800' : 'text-gray-500 hover:text-gray-300'}`}
            >
                <Brain className="w-3 h-3" /> Research Journal
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 w-full md:w-auto">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input 
                    type="text" 
                    placeholder="Search library..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9 pr-4 py-2 bg-gray-950 border border-gray-800 rounded-lg text-xs text-white focus:border-cyan-500 outline-none w-48"
                />
            </div>
            <select 
                value={filterElement || ''} 
                onChange={(e) => { playSound.click(); setFilterElement(e.target.value || null); }}
                className="px-3 py-2 bg-gray-950 border border-gray-800 rounded-lg text-xs text-gray-400 focus:border-cyan-500 outline-none cursor-pointer"
            >
                <option value="">Filter Element: All</option>
                {ELEMENTS.map(e => <option key={e.symbol} value={e.symbol}>{e.symbol} - {e.name}</option>)}
            </select>
        </div>
      </div>

      {activeTab === 'STORAGE' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMaterials.length === 0 ? (
                <div className="col-span-full py-20 text-center border border-dashed border-gray-800 rounded-xl bg-gray-900/10">
                    <FlaskRound className="w-12 h-12 text-gray-800 mx-auto mb-4" />
                    <p className="text-gray-600 font-mono text-xs uppercase tracking-widest">No synthesized patterns found.</p>
                </div>
            ) : (
                filteredMaterials.map(material => (
                    <div 
                        key={material.id} 
                        className={`bg-gray-900 border transition-all duration-300 rounded-xl overflow-hidden group hover:border-gray-700 ${
                          expandedId === material.id 
                          ? 'border-cyan-500/50 shadow-2xl scale-[1.02]' 
                          : (GRADE_COLORS[material.grade as keyof typeof GRADE_COLORS] || 'border-gray-800 shadow-sm')
                        }`}
                    >
                        <div onClick={() => { playSound.click(); setExpandedId(expandedId === material.id ? null : material.id); }} className="p-5 cursor-pointer">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-gray-950 border border-gray-800 flex items-center justify-center text-cyan-500">
                                        {getStructureIcon(material.structureType, "w-6 h-6")}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white text-sm group-hover:text-cyan-400 transition-colors uppercase tracking-tight">{material.name}</h3>
                                        <div className="text-[10px] text-gray-600 font-mono">{material.grade} GRADE</div>
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-2">
                                <StatBar label="STR" value={material.stats.tensileStrength} colorClass="bg-cyan-500" />
                                <StatBar label="HEAT" value={material.stats.thermalResistance} colorClass="bg-red-500" />
                            </div>
                            <div className="mt-4 flex flex-wrap gap-1">
                                {material.composition.map(c => (
                                    <span key={c.element.symbol} className="px-1.5 py-0.5 bg-black rounded text-[8px] font-mono text-gray-400 border border-gray-900">
                                        {c.element.symbol} {c.percentage}%
                                    </span>
                                ))}
                            </div>
                        </div>
                        {expandedId === material.id && (
                            <div className="px-5 pb-5 pt-0 bg-gray-950/50 animate-slide-down">
                                <div className="h-px bg-gray-800 mb-4" />
                                <div className="bg-cyan-900/10 p-3 rounded border border-cyan-900/20 mb-4">
                                    <p className="text-xs text-cyan-200 italic font-mono leading-relaxed">
                                        "{material.description}"
                                    </p>
                                </div>
                                <StructureVisualizer data={material.visualization} />
                                <button onClick={(e) => { e.stopPropagation(); playSound.click(); onDelete(material.id); }} className="mt-4 w-full py-2 flex items-center justify-center gap-2 text-[10px] text-red-500 hover:bg-red-950/20 rounded transition-colors uppercase font-black tracking-widest">
                                    <Trash2 className="w-3 h-3" /> Deconstruct Pattern
                                </button>
                            </div>
                        )}
                    </div>
                ))
            )}
          </div>
      ) : (
          <div className="space-y-12">
            <div className="bg-purple-950/10 border border-purple-900/30 p-8 rounded-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                    <Brain className="w-48 h-48" />
                </div>
                <h2 className="text-xl font-black text-white mb-2 uppercase tracking-tighter italic">Personal Research Journal</h2>
                <p className="text-gray-400 text-xs leading-relaxed max-w-2xl mb-6 font-light">
                    My personal logs of molecular interactions. Every synthesis is a data point. 
                    I've cataloged <span className="text-purple-400 font-bold">{discoveredPairs.length}</span> unique element pairings so far. 
                    New patterns emerge as I experiment with concentration levels.
                </p>
                <div className="flex items-center gap-8">
                    <div>
                        <div className="text-[10px] text-gray-600 uppercase font-bold mb-1 tracking-widest">Discoveries</div>
                        <div className="text-2xl font-black text-white">{discoveredPairs.length}</div>
                    </div>
                    <div className="h-8 w-px bg-gray-800"></div>
                    <div>
                        <div className="text-[10px] text-gray-600 uppercase font-bold mb-1 tracking-widest">Active Filters</div>
                        <div className="text-xs font-mono text-purple-400">{filterElement ? `Element: ${filterElement}` : 'Viewing All'}</div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {discoveredPairs.length === 0 ? (
                    <div className="col-span-full py-20 text-center border border-dashed border-gray-800 rounded-xl bg-gray-900/10">
                        <Beaker className="w-12 h-12 text-gray-800 mx-auto mb-4" />
                        <p className="text-gray-600 font-mono text-xs uppercase tracking-widest">No research data recorded yet.</p>
                        <p className="text-gray-700 text-[10px] mt-2 italic">Try mixing two or more elements in the workbench.</p>
                    </div>
                ) : (
                    discoveredPairs.map((pair, idx) => (
                        <div key={idx} className="p-6 rounded-xl border bg-gray-900 border-purple-500/30 shadow-lg group relative overflow-hidden transition-all hover:scale-[1.01]">
                            <div className="flex justify-between items-start mb-6">
                                <div className="flex gap-4">
                                    <div className="relative">
                                        <div className="w-12 h-12 rounded-lg bg-black border border-gray-800 flex items-center justify-center font-bold text-white text-lg shadow-inner">{pair.e1.symbol}</div>
                                        <div className="absolute -top-1 -right-1 text-[8px] bg-purple-600 text-white px-1 rounded">{pair.e1.number}</div>
                                    </div>
                                    <div className="flex items-center justify-center text-gray-700 h-12">
                                        <div className="w-4 h-px bg-gray-800"></div>
                                    </div>
                                    <div className="relative">
                                        <div className="w-12 h-12 rounded-lg bg-black border border-gray-800 flex items-center justify-center font-bold text-white text-lg shadow-inner">{pair.e2.symbol}</div>
                                        <div className="absolute -top-1 -right-1 text-[8px] bg-purple-600 text-white px-1 rounded">{pair.e2.number}</div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Interaction Log</div>
                                    <div className="text-[8px] font-mono text-purple-400">{pair.key}</div>
                                </div>
                            </div>
                            
                            <div className="bg-black/40 p-5 rounded-lg border border-gray-800 relative">
                                <div className="absolute -left-1.5 top-5 w-3 h-3 bg-purple-500 rounded-full blur-[2px] opacity-40 animate-pulse"></div>
                                <h4 className="text-[10px] font-black text-purple-500 mb-3 uppercase tracking-widest flex items-center gap-2">
                                    <Pipette className="w-3 h-3" /> Field Observation
                                </h4>
                                <p className="text-xs text-gray-300 leading-relaxed italic font-mono pl-4 border-l border-purple-900/50">
                                    {getScientistMonologue(pair.e1.symbol, pair.e2.symbol, materials)}
                                </p>
                            </div>

                            <div className="mt-4 flex items-center justify-between text-[9px] text-gray-600 font-mono uppercase">
                                <span>Verification Level: HIGH</span>
                                <span className="flex items-center gap-1"><Info className="w-2.5 h-2.5" /> Data persisted to Aether core</span>
                            </div>
                        </div>
                    ))
                )}
            </div>
          </div>
      )}
    </div>
  );
};

export default MaterialDatabase;
