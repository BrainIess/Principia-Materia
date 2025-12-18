import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ELEMENTS, STRUCTURE_TYPES, getGrade, GRADE_COLORS, STRUCTURE_INFO } from '../constants';
import { synthesizeMaterial } from '../services/geminiService';
import { generateStructureVisualization } from '../utils/structureGenerator';
import { ChemicalElement, Material, MaterialVisualization, ElementCategory } from '../types';
import { playSound } from '../utils/audio';
import { Atom, Zap, Trash2, Save, Activity, Layers, AlertCircle, Loader2, Hexagon, Circle, Link as LinkIcon, Grid, Box, Orbit, Shield, FlaskConical, Skull, Sparkles, Info } from 'lucide-react';

interface WorkbenchProps {
  onMaterialCreated: (material: Material) => void;
  clearanceLevel: number;
}

const SynthesisAnimation: React.FC<{ composition: { element: ChemicalElement; percentage: number }[], structure: string }> = ({ composition, structure }) => {
  const [phase, setPhase] = useState<'POUR' | 'HEAT' | 'CRUSH' | 'STABILIZE'>('POUR');

  useEffect(() => {
    setPhase('POUR');
    playSound.pour();
    playSound.bubbles();

    const t1 = setTimeout(() => {
        setPhase('HEAT');
        playSound.fire();
    }, 1800);

    const t2 = setTimeout(() => {
        setPhase('CRUSH');
        playSound.crush();
    }, 3800);

    const t3 = setTimeout(() => {
        setPhase('STABILIZE');
        playSound.success();
    }, 5500);

    return () => {
        clearTimeout(t1); clearTimeout(t2); clearTimeout(t3);
    };
  }, []);

  return (
    <div className="absolute inset-0 z-50 bg-black/95 flex flex-col items-center justify-center overflow-hidden rounded-xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.1),transparent)]"></div>

        <div className="relative w-full h-full flex flex-col items-center justify-center">
            {phase === 'POUR' && (
                <div className="animate-fade-in flex flex-col items-center">
                    <div className="w-1 h-64 bg-gradient-to-b from-cyan-400 to-transparent relative">
                         {Array.from({length: 30}).map((_, i) => (
                             <div key={i} className="absolute bottom-0 w-2 h-2 bg-cyan-400 rounded-full animate-ping opacity-60" 
                                  style={{ left: `${Math.random()*20-10}px`, animationDelay: `${Math.random()}s` }}></div>
                         ))}
                    </div>
                    <div className="mt-8 text-cyan-500 font-black tracking-[0.5em] text-sm animate-pulse">INFUSING RAW MATTER</div>
                </div>
            )}

            {phase === 'HEAT' && (
                <div className="animate-fade-in flex flex-col items-center">
                    <div className="relative w-48 h-48 rounded-full border-4 border-orange-500/30 flex items-center justify-center">
                         <div className="absolute inset-0 bg-orange-600/20 blur-3xl animate-pulse"></div>
                         <FlaskConical className="w-16 h-16 text-orange-500 animate-bounce" />
                         {Array.from({length: 20}).map((_, i) => (
                             <div key={i} className="absolute w-2 h-8 bg-orange-400 blur-[1px] rounded-full" 
                                  style={{ transform: `rotate(${Math.random()*360}deg) translateY(-80px)`, opacity: Math.random() }}></div>
                         ))}
                    </div>
                    <div className="mt-8 text-orange-500 font-black tracking-[0.5em] text-sm">REACTIVE THERMAL SPIKE</div>
                </div>
            )}

            {phase === 'CRUSH' && (
                <div className="animate-fade-in flex flex-col items-center w-full px-20">
                    <div className="w-full h-2 bg-white/20 relative overflow-hidden">
                        <div className="absolute inset-0 bg-white animate-[slide_0.5s_linear_infinite]"></div>
                    </div>
                    <div className="text-white text-6xl font-black italic tracking-tighter shake-animation my-10">COMPRESSING</div>
                    <div className="w-full h-2 bg-white/20 relative overflow-hidden">
                        <div className="absolute inset-0 bg-white animate-[slide_0.5s_linear_infinite]" style={{animationDirection:'reverse'}}></div>
                    </div>
                    <style>{`@keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(100%); } }`}</style>
                </div>
            )}

            {phase === 'STABILIZE' && (
                <div className="animate-fade-in flex flex-col items-center">
                    <div className="relative w-64 h-64 flex items-center justify-center">
                         <Atom className="w-32 h-32 text-emerald-500 animate-spin" />
                         <div className="absolute inset-0 border-2 border-emerald-500/50 rounded-full animate-ping"></div>
                         <div className="absolute inset-4 border-2 border-emerald-400/30 rounded-full animate-ping" style={{animationDelay:'0.5s'}}></div>
                    </div>
                    <div className="mt-8 text-emerald-500 font-black tracking-[0.5em] text-sm">STABILIZING ATOMIC MATRIX</div>
                </div>
            )}
        </div>
    </div>
  )
}

const Workbench: React.FC<WorkbenchProps> = ({ onMaterialCreated, clearanceLevel }) => {
  const [composition, setComposition] = useState<{ element: ChemicalElement; percentage: number }[]>([]);
  const [selectedElement, setSelectedElement] = useState<ChemicalElement | null>(null);
  const [percentInput, setPercentInput] = useState<number>(10);
  const [structure, setStructure] = useState<string>(STRUCTURE_TYPES[0]);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [synthesisResult, setSynthesisResult] = useState<Material | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const availableElements = ELEMENTS.filter(e => e.tier <= clearanceLevel);
  const totalPercentage = composition.reduce((acc, curr) => acc + curr.percentage, 0);

  const addElement = () => {
    if (!selectedElement || totalPercentage + percentInput > 100) return;
    playSound.click();
    setComposition(prev => [...prev, { element: selectedElement, percentage: percentInput }]);
    setSelectedElement(null);
    setSynthesisResult(null);
  };

  const removeElement = (index: number) => {
    playSound.click();
    setComposition(prev => prev.filter((_, i) => i !== index));
    setSynthesisResult(null);
  };

  const handleSynthesize = async () => {
    if (totalPercentage !== 100) return;
    setIsSynthesizing(true);
    setSynthesisResult(null);
    try {
      const apiPromise = synthesizeMaterial(composition, structure, clearanceLevel);
      await new Promise(resolve => setTimeout(resolve, 6500));
      const resultData = await apiPromise;
      const vizData = generateStructureVisualization(composition, structure);
      const grade = getGrade(resultData);
      setSynthesisResult({
        id: Date.now().toString(),
        name: resultData.name,
        composition: [...composition],
        structureType: structure,
        stats: resultData,
        description: resultData.description,
        flaws: resultData.flaws || [],
        visualization: vizData,
        grade: grade
      });
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch (e) {
      alert("Synthesis reactor leak detected.");
    } finally {
      setIsSynthesizing(false);
    }
  };

  const saveMaterial = () => {
    playSound.success();
    if (synthesisResult) {
      onMaterialCreated(synthesisResult);
      setComposition([]);
      setSynthesisResult(null);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-auto min-h-full p-6 overflow-y-auto animate-fade-in pb-20">
      <div className="flex-1 space-y-6">
        <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-6 backdrop-blur shadow-2xl">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <Atom className="text-cyan-500 animate-pulse" /> Material Synthesis Bay
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 mb-6">
            {availableElements.map(el => (
              <button key={el.symbol} 
                onMouseEnter={() => playSound.hover()}
                onClick={() => { playSound.click(); setSelectedElement(el); }}
                className={`p-3 rounded-lg border text-left transition-all relative overflow-hidden group ${
                  selectedElement?.symbol === el.symbol ? 'bg-cyan-900/40 border-cyan-500 ring-2 ring-cyan-500/50' : 'bg-gray-950 border-gray-800 hover:border-gray-600'
                }`}>
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold font-mono text-xl text-white tracking-tighter">{el.symbol}</span>
                </div>
                <div className="text-[10px] text-gray-500 uppercase tracking-tighter truncate">{el.name}</div>
              </button>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-4 items-end bg-black/40 p-4 rounded-lg border border-gray-800">
             <div className="flex-1 w-full">
               <label className="text-[10px] text-gray-500 uppercase font-bold block mb-2 tracking-widest">Atomic Concentration</label>
               <input type="range" min="5" max={100 - totalPercentage} step="5" value={percentInput}
                 onChange={(e) => setPercentInput(parseInt(e.target.value))}
                 className="w-full accent-cyan-500" disabled={!selectedElement || totalPercentage >= 100} />
               <div className="flex justify-between text-[10px] font-mono text-gray-500 mt-2">
                 <span>5%</span> <span className="text-cyan-400 font-bold">{percentInput}%</span> <span>{100 - totalPercentage}% Max</span>
               </div>
             </div>
             <button onClick={addElement} disabled={!selectedElement || totalPercentage >= 100}
               className="px-6 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-30 text-white rounded font-black text-xs tracking-widest transition-all border border-gray-700 uppercase">ADD TO CHAMBER</button>
          </div>
        </div>
        <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-6 backdrop-blur">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <Layers className="text-purple-500" /> Lattice Geometry
          </h2>
          <div className="flex flex-wrap gap-2 mb-4">
            {STRUCTURE_TYPES.map(s => (
              <button key={s} onMouseEnter={() => playSound.hover()} onClick={() => { playSound.click(); setStructure(s); }}
                className={`px-4 py-2 rounded-lg border text-[10px] font-black tracking-widest transition-all uppercase ${
                  structure === s ? 'bg-purple-900/40 border-purple-500 text-purple-200' : 'bg-gray-950 border-gray-800 text-gray-500 hover:border-gray-700'
                }`}>{s}</button>
            ))}
          </div>
          <div className="bg-purple-900/10 border border-purple-900/20 p-4 rounded-lg flex gap-4 items-start animate-fade-in">
             <Info className="w-5 h-5 text-purple-500 shrink-0" />
             <div>
                <div className="text-purple-300 font-bold text-sm mb-1">{structure}</div>
                <div className="text-gray-400 text-xs leading-relaxed">{STRUCTURE_INFO[structure].desc}</div>
                <div className="text-[9px] font-bold text-purple-400 mt-2 uppercase tracking-widest">{STRUCTURE_INFO[structure].bonus}</div>
             </div>
          </div>
        </div>
      </div>
      <div className="w-full lg:w-[400px] flex flex-col gap-6 shrink-0">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 relative overflow-hidden flex flex-col min-h-[450px]">
          {isSynthesizing && <SynthesisAnimation composition={composition} structure={structure} />}
          <h2 className="text-xl font-bold text-white mb-4 flex justify-between items-center">
             <span className="flex items-center gap-2"><Activity className="text-emerald-500" /> Chamber</span>
             <span className={`font-mono text-sm ${totalPercentage === 100 ? 'text-emerald-500' : 'text-gray-500'}`}>{totalPercentage}% / 100%</span>
          </h2>
          <div className="flex-1 bg-black/40 rounded-lg p-4 mb-4 border border-gray-800 space-y-2 overflow-y-auto max-h-[300px]">
             {composition.length === 0 ? (
               <div className="h-40 flex items-center justify-center text-gray-700 font-mono text-xs uppercase tracking-widest">Awaiting Material Input</div>
             ) : (
               composition.map((c, i) => (
                 <div key={i} className="flex justify-between items-center bg-gray-950 p-3 rounded border border-gray-800 animate-slide-up group">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-gray-900 border border-gray-800 flex items-center justify-center font-bold font-mono text-gray-400 group-hover:text-cyan-400 transition-colors">{c.element.symbol}</div>
                      <div>
                        <div className="text-xs text-gray-200 font-bold">{c.element.name}</div>
                        <div className="text-[9px] text-gray-600 font-bold uppercase">{c.element.category}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-cyan-400 font-bold">{c.percentage}%</span>
                      <button onClick={() => removeElement(i)} className="text-gray-700 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                 </div>
               ))
             )}
          </div>
          <button onClick={handleSynthesize} disabled={totalPercentage !== 100 || isSynthesizing}
             className={`w-full py-3 rounded-lg font-black text-xs tracking-[0.3em] uppercase transition-all flex items-center justify-center gap-2 border ${
               totalPercentage === 100 && !isSynthesizing ? 'bg-cyan-600 hover:bg-cyan-500 text-white border-cyan-400 shadow-lg' : 'bg-gray-800 text-gray-600 border-gray-700 cursor-not-allowed'
             }`}>
             {isSynthesizing ? <Loader2 className="animate-spin w-4 h-4" /> : <Zap className="w-4 h-4" />} {isSynthesizing ? 'Processing...' : 'Synthesize'}
          </button>
        </div>
        {synthesisResult && (
          <div ref={resultsRef} className={`bg-gray-950 border-2 rounded-xl p-6 animate-slide-up ${GRADE_COLORS[synthesisResult.grade as keyof typeof GRADE_COLORS] || 'border-gray-800'}`}>
             <div className="flex justify-between items-start mb-4">
               <div>
                 <div className="text-[9px] text-emerald-500 uppercase font-black tracking-widest mb-1">Success</div>
                 <h3 className="text-xl font-black text-white">{synthesisResult.name}</h3>
               </div>
               <div className="bg-black/50 p-2 rounded text-center border border-gray-800 min-w-[50px]">
                 <div className="text-[8px] text-gray-500 uppercase">Grade</div>
                 <div className="text-lg font-black text-white">{synthesisResult.grade}</div>
               </div>
             </div>
             <p className="text-xs text-gray-400 leading-relaxed mb-4">{synthesisResult.description}</p>
             <button onClick={saveMaterial} className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-black tracking-[0.2em] text-[10px] flex items-center justify-center gap-2 transition-all uppercase shadow-md">
               <Save className="w-4 h-4" /> Finalize Pattern
             </button>
          </div>
        )}
      </div>
      <style>{`.shake-animation { animation: shake 0.2s linear infinite; } @keyframes shake { 0%{transform: translate(0,0)} 25%{transform: translate(2px,2px)} 50%{transform: translate(-2px,2px)} 75%{transform: translate(2px,-2px)} 100%{transform: translate(0,0)} }`}</style>
    </div>
  );
};

export default Workbench;
