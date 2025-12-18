import React, { useState, useMemo } from 'react';
import { Mission, Material, MaterialStats, MissionRequirement } from '../types';
import { runSimulation } from '../services/geminiService';
import { Rocket, AlertTriangle, CheckCircle, XCircle, ChevronRight, Loader2, Play, Radio, DownloadCloud, Target, Check, X, History, Lock, Terminal, Globe, Scale, ShieldAlert, Zap, Flame, Droplets } from 'lucide-react';

interface MissionControlProps {
  materials: Material[];
  onMissionSuccess: (newClearanceLevel: number) => void;
  clearanceLevel: number;
  missions: Mission[];
  onUpdateMissions: (missions: Mission[]) => void;
  onResetMissions?: () => void;
}

const getHints = (reqs: MissionRequirement[]) => {
    if (!reqs) return [];
    return reqs.map(r => {
      switch(r.stat) {
        case 'tensileStrength': 
            return { icon: Scale, text: "Structural integrity critical. Reinforce lattice for maximum Tensile Strength." };
        case 'thermalResistance': 
            return { icon: Flame, text: "Extreme thermal spikes predicted. Material must withstand high Heat." };
        case 'conductivity': 
            return { icon: Zap, text: "Mission requires efficient energy transfer. Prioritize Conductivity." };
        case 'corrosionResistance': 
            return { icon: Droplets, text: "Corrosive atmosphere detected. Chemical inertness (Corrosion Res) is vital." };
        case 'density': 
            return { icon: ShieldAlert, text: "Additional mass required for stability/shielding. Increase Density." };
        default: 
            return { icon: Target, text: `Focus on maximizing ${r.stat}.` };
      }
    });
};

const MissionControl: React.FC<MissionControlProps> = ({ materials, onMissionSuccess, clearanceLevel, missions, onUpdateMissions, onResetMissions }) => {
  
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('');
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState<{
    success: boolean;
    outcomeDescription: string;
    damageReport: string;
  } | null>(null);
  const [unlockedTierNotification, setUnlockedTierNotification] = useState<number | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  // LOGIC: Linear progression. Show 3 "Active" missions.
  const activeMissionData = useMemo(() => {
    let lastCompletedIndex = -1;
    for (let i = 0; i < missions.length; i++) {
        if (missions[i].status === 'SUCCESS') {
            lastCompletedIndex = i;
        } else {
            break; 
        }
    }

    const activeStartIndex = lastCompletedIndex + 1;
    const activeMissions = missions.slice(activeStartIndex, activeStartIndex + 3);
    const completedMissions = missions.slice(0, activeStartIndex);

    return { activeMissions, completedMissions, nextLockedIndex: activeStartIndex + 3 };
  }, [missions]);

  const handleSelectMission = (mission: Mission) => {
    setSelectedMission(mission);
    setSimulationResult(null);
    setSelectedMaterialId('');
  };

  const handleRunSimulation = async () => {
    if (!selectedMission || !selectedMaterialId) return;

    const material = materials.find(m => m.id === selectedMaterialId);
    if (!material) return;

    setIsSimulating(true);
    setSimulationResult(null);

    // Artificial delay for tension
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
      const result = await runSimulation(
        selectedMission.description,
        selectedMission.environment,
        selectedMission.requirements,
        material.name,
        material.stats
      );

      setSimulationResult(result);

      if (result.success) {
        const updatedMission = { 
          ...selectedMission, 
          status: 'SUCCESS' as const, 
          outcome: result.outcomeDescription 
        };

        const updatedMissions = missions.map(m => 
          m.id === selectedMission.id ? updatedMission : m
        );
        
        onUpdateMissions(updatedMissions);
        setSelectedMission(updatedMission);

        // Check for unlocks
        // Logic: If mission was previously NOT success, and it has an unlock tier higher than current
        if (selectedMission.status !== 'SUCCESS' && selectedMission.unlocksTier && selectedMission.unlocksTier > clearanceLevel) {
           onMissionSuccess(selectedMission.unlocksTier);
           setUnlockedTierNotification(selectedMission.unlocksTier);
        }
      } else {
         const updatedMission = { ...selectedMission, status: 'FAILURE' as const };
         const updatedMissions = missions.map(m => 
          m.id === selectedMission.id ? updatedMission : m
        );
        onUpdateMissions(updatedMissions);
        setSelectedMission(updatedMission);
      }
      
    } catch (error) {
      console.error("Simulation failed", error);
      alert("Simulation error. See console.");
    } finally {
      setIsSimulating(false);
    }
  };

  if (missions.length === 0) {
      return (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-fade-in overflow-y-auto">
              <div className="bg-gray-900 border border-gray-800 p-8 rounded-2xl max-w-md w-full shadow-2xl relative overflow-hidden">
                   <div className="absolute inset-0 bg-cyan-500/5 pointer-events-none"></div>
                   <Radio className="w-16 h-16 text-gray-700 mx-auto mb-6" />
                   <h2 className="text-2xl font-bold text-white mb-2">Comms Silent</h2>
                   <p className="text-gray-500 mb-8 font-mono text-sm">No active directives received from Command.</p>
                   
                   {onResetMissions ? (
                       <button 
                         onClick={onResetMissions}
                         className="w-full py-4 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-bold uppercase tracking-widest flex items-center justify-center gap-3 transition-colors group"
                       >
                           <DownloadCloud className="w-5 h-5 group-hover:scale-110 transition-transform" />
                           Download Directives
                       </button>
                   ) : (
                       <div className="text-red-500 text-xs">Error: Link to Command Lost</div>
                   )}
              </div>
          </div>
      )
  }

  // Helper to check requirements against selected material
  const getRequirementStatus = (req: { stat: string; minValue: number }, material: Material) => {
      const val = material.stats[req.stat as keyof typeof material.stats];
      if (val >= req.minValue) return 'pass';
      if (val >= req.minValue - 5) return 'warn';
      return 'fail';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full p-6 animate-fade-in overflow-y-auto pb-32">
       {/* Mission List */}
       <div className="lg:col-span-4 space-y-4 flex flex-col h-fit">
         <div className="flex justify-between items-center mb-2">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Rocket className="text-emerald-500" /> Active Directives
            </h2>
            {onResetMissions && (
                <button 
                  onClick={onResetMissions} 
                  title="Reset / Download New Missions"
                  className="text-gray-600 hover:text-cyan-500 p-1"
                >
                    <DownloadCloud className="w-4 h-4" />
                </button>
            )}
         </div>

         {/* Toggle History */}
         <div className="flex gap-2">
            <button 
                onClick={() => setShowHistory(false)}
                className={`flex-1 py-2 text-xs font-mono font-bold rounded uppercase ${!showHistory ? 'bg-emerald-900/30 text-emerald-400 border border-emerald-900' : 'bg-gray-900 text-gray-600 border border-gray-800'}`}
            >
                Current Ops
            </button>
            <button 
                onClick={() => setShowHistory(true)}
                className={`flex-1 py-2 text-xs font-mono font-bold rounded uppercase flex items-center justify-center gap-2 ${showHistory ? 'bg-cyan-900/30 text-cyan-400 border border-cyan-900' : 'bg-gray-900 text-gray-600 border border-gray-800'}`}
            >
                <History className="w-3 h-3" /> Log ({activeMissionData.completedMissions.length})
            </button>
         </div>

         <div className="space-y-3">
           
           {!showHistory ? (
                <>
                {activeMissionData.activeMissions.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 font-mono text-sm border border-gray-800 rounded bg-gray-900/30">
                        All directives completed. Awaiting further orders.
                    </div>
                ) : (
                    activeMissionData.activeMissions.map(mission => (
                        <button
                        key={mission.id}
                        onClick={() => handleSelectMission(mission)}
                        className={`w-full text-left p-4 rounded-xl border transition-all relative overflow-hidden group ${
                            selectedMission?.id === mission.id
                            ? 'bg-emerald-900/20 border-emerald-500 ring-1 ring-emerald-500/50'
                            : 'bg-gray-900 border-gray-800 hover:border-gray-600'
                        }`}
                        >
                        {mission.status === 'SUCCESS' && (
                            <div className="absolute right-0 top-0 p-2 text-emerald-500">
                            <CheckCircle className="w-5 h-5" />
                            </div>
                        )}
                        <div className="flex justify-between items-center mb-1">
                            <div className="text-xs font-mono text-gray-500">{mission.difficulty}</div>
                            {mission.requirements && mission.requirements.length > 1 && (
                                <div className="text-[10px] bg-gray-950 px-1.5 py-0.5 rounded text-cyan-500 font-mono border border-cyan-900">
                                    {mission.requirements.length} REQS
                                </div>
                            )}
                        </div>
                        
                        <div className="font-bold text-white mb-2 truncate">{mission.title}</div>
                        <div className="flex items-center gap-2 text-xs text-gray-400">
                            <span className={`w-2 h-2 rounded-full ${
                                mission.status === 'SUCCESS' ? 'bg-emerald-500' : 
                                mission.status === 'FAILURE' ? 'bg-red-500' : 'bg-yellow-500'
                            }`}></span>
                            {mission.status}
                        </div>
                        </button>
                    ))
                )}
                
                {/* Visual Placeholder for Locked Missions */}
                {missions[activeMissionData.nextLockedIndex] && (
                     <div className="w-full text-left p-4 rounded-xl border border-gray-800 bg-gray-950 opacity-50 flex items-center justify-center gap-2 text-gray-600">
                        <Lock className="w-4 h-4" /> <span className="text-xs font-mono uppercase">Next Directives Locked</span>
                     </div>
                )}
                </>
           ) : (
               activeMissionData.completedMissions.map(mission => (
                    <button
                        key={mission.id}
                        onClick={() => handleSelectMission(mission)}
                        className={`w-full text-left p-4 rounded-xl border transition-all relative overflow-hidden group opacity-70 hover:opacity-100 ${
                            selectedMission?.id === mission.id
                            ? 'bg-cyan-900/20 border-cyan-500'
                            : 'bg-gray-900 border-gray-800'
                        }`}
                        >
                        <div className="absolute right-0 top-0 p-2 text-emerald-500">
                            <CheckCircle className="w-4 h-4" />
                        </div>
                        <div className="font-bold text-gray-300 mb-1 truncate">{mission.title}</div>
                        <div className="text-[10px] font-mono text-emerald-500">COMPLETED</div>
                    </button>
               ))
           )}

         </div>
       </div>

       {/* Mission Detail / Simulation */}
       <div className="lg:col-span-8">
         {selectedMission ? (
           <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 h-fit flex flex-col relative overflow-hidden">
             
             {/* Header */}
             <div className="mb-6 border-b border-gray-800 pb-6">
               <div className="flex justify-between items-start mb-4">
                  <div>
                    <h2 className="text-3xl font-black text-white mb-1 tracking-tight">{selectedMission.title}</h2>
                    <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            selectedMission.difficulty === 'Tier 1' ? 'bg-cyan-900/30 text-cyan-400 border border-cyan-800' :
                            selectedMission.difficulty === 'Tier 5' ? 'bg-purple-900/30 text-purple-400 border border-purple-800' :
                            'bg-gray-800 text-gray-400 border border-gray-700'
                        }`}>
                            {selectedMission.difficulty}
                        </span>
                        {selectedMission.status === 'SUCCESS' && (
                            <span className="text-emerald-500 font-mono text-xs font-bold flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" /> COMPLETE
                            </span>
                        )}
                    </div>
                  </div>
               </div>

               {/* Mission Briefing Card */}
               <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden relative">
                   <div className="absolute top-0 left-0 w-1 h-full bg-cyan-600"></div>
                   
                   {/* Briefing Body */}
                   <div className="p-6">
                       <h3 className="text-cyan-500 font-mono font-bold text-xs uppercase tracking-widest mb-3 flex items-center gap-2">
                           <Terminal className="w-4 h-4" /> Incoming Transmission
                       </h3>
                       <p className="text-gray-300 font-light leading-relaxed mb-6 font-mono text-sm">
                           "{selectedMission.description}"
                       </p>

                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-gray-900">
                           {/* Environment */}
                           <div>
                               <h4 className="text-gray-500 font-bold text-[10px] uppercase tracking-wider mb-2">Environment Scan</h4>
                               <div className="flex items-start gap-3 bg-gray-900/50 p-3 rounded border border-gray-800">
                                   <Globe className="w-5 h-5 text-indigo-400 mt-0.5" />
                                   <div>
                                       <div className="text-indigo-300 font-bold text-sm">{selectedMission.environment}</div>
                                       <div className="text-gray-600 text-xs mt-1">Hazard Level: High</div>
                                   </div>
                               </div>
                           </div>

                           {/* Hints */}
                           <div>
                               <h4 className="text-gray-500 font-bold text-[10px] uppercase tracking-wider mb-2">Engineering Advisory</h4>
                               <div className="space-y-2">
                                   {getHints(selectedMission.requirements).map((hint, idx) => (
                                       <div key={idx} className="flex items-start gap-2 text-xs text-gray-400">
                                           <hint.icon className="w-4 h-4 text-yellow-500/80 shrink-0" />
                                           <span>{hint.text}</span>
                                       </div>
                                   ))}
                               </div>
                           </div>
                       </div>
                   </div>
               </div>
               
               {/* Technical Specs (Requirements) */}
               <div className="mt-6 flex flex-wrap gap-2">
                   {selectedMission.requirements?.map((req, idx) => (
                       <div key={idx} className="bg-gray-900 px-3 py-1.5 rounded border border-gray-800 text-xs font-mono flex items-center gap-2 opacity-60 hover:opacity-100 transition-opacity">
                           <Target className="w-3 h-3 text-gray-500" />
                           <span className="text-gray-500 uppercase">{req.stat.replace(/([A-Z])/g, ' $1')}</span>
                           <span className="text-cyan-500 font-bold">&gt; {req.minValue}</span>
                       </div>
                   ))}
               </div>
             </div>

             {/* Unlocked Notification Overlay */}
             {unlockedTierNotification && (
               <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center animate-fade-in">
                  <div className="bg-gray-900 border-2 border-cyan-500 p-8 rounded-xl max-w-md text-center shadow-[0_0_50px_rgba(6,182,212,0.3)]">
                    <div className="text-cyan-500 font-bold tracking-widest text-sm mb-2">ACCESS GRANTED</div>
                    <h3 className="text-3xl font-bold text-white mb-4">Level {unlockedTierNotification} Clearance</h3>
                    <p className="text-gray-400 mb-6">
                      Mission successful. New elements have been unlocked in the Workbench. 
                    </p>
                    <button 
                      onClick={() => setUnlockedTierNotification(null)}
                      className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded uppercase tracking-wider transition-colors"
                    >
                      Acknowledge
                    </button>
                  </div>
               </div>
             )}

             {/* Simulation Control */}
             <div className="flex-1 flex flex-col justify-end">
               {!simulationResult ? (
                 <div className="bg-gray-950/50 p-6 rounded-xl border border-gray-800">
                   <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                     <AlertTriangle className="text-yellow-500 w-5 h-5" /> Select Material for Deployment
                   </h3>
                   
                   {materials.length === 0 ? (
                      <div className="text-center py-8 text-gray-500 font-mono text-sm">
                        No materials in library. Visit Workbench to synthesize.
                      </div>
                   ) : (
                     <div className="flex flex-col gap-4">
                       <select 
                         value={selectedMaterialId}
                         onChange={(e) => setSelectedMaterialId(e.target.value)}
                         className="w-full bg-gray-900 border border-gray-700 text-white p-3 rounded focus:border-cyan-500 outline-none transition-colors"
                       >
                         <option value="">-- Select Synthesized Material --</option>
                         {materials.map(m => (
                           <option key={m.id} value={m.id}>
                             {m.name} (Grade: {m.grade || 'N/A'})
                           </option>
                         ))}
                       </select>

                       {/* Pre-Flight Check Display */}
                       {selectedMaterialId && (
                         <div className="bg-gray-900 p-4 rounded border border-gray-700">
                             <div className="text-xs text-gray-500 uppercase font-bold mb-2">Pre-Flight Check</div>
                             <div className="space-y-2">
                                 {selectedMission.requirements?.map((req, idx) => {
                                     const material = materials.find(m => m.id === selectedMaterialId);
                                     if (!material) return null;
                                     const status = getRequirementStatus(req, material);
                                     
                                     return (
                                         <div key={idx} className="flex justify-between items-center text-sm font-mono border-b border-gray-800 pb-1 last:border-0">
                                             <span className="text-gray-400">{req.stat.replace(/([A-Z])/g, ' $1')} ({req.minValue})</span>
                                             <div className="flex items-center gap-2">
                                                 <span className={`font-bold ${
                                                     status === 'pass' ? 'text-emerald-400' : 
                                                     status === 'warn' ? 'text-yellow-400' : 'text-red-400'
                                                 }`}>
                                                     {material.stats[req.stat as keyof MaterialStats]}
                                                 </span>
                                                 {status === 'pass' && <Check className="w-4 h-4 text-emerald-500" />}
                                                 {status === 'warn' && <AlertTriangle className="w-4 h-4 text-yellow-500" />}
                                                 {status === 'fail' && <X className="w-4 h-4 text-red-500" />}
                                             </div>
                                         </div>
                                     )
                                 })}
                             </div>
                         </div>
                       )}

                       <button
                         onClick={handleRunSimulation}
                         disabled={!selectedMaterialId || isSimulating || selectedMission.status === 'SUCCESS'}
                         className={`w-full py-4 rounded font-bold text-lg tracking-widest uppercase transition-all flex items-center justify-center gap-2
                           ${!selectedMaterialId || isSimulating || selectedMission.status === 'SUCCESS'
                             ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                             : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.4)]'}
                         `}
                       >
                         {isSimulating ? <Loader2 className="animate-spin" /> : <Play className="fill-current" />}
                         {selectedMission.status === 'SUCCESS' ? 'Mission Already Completed' : isSimulating ? 'Running Simulation...' : 'Initiate Simulation'}
                       </button>
                     </div>
                   )}
                 </div>
               ) : (
                 <div className={`p-6 rounded-xl border animate-slide-up ${
                   simulationResult.success 
                     ? 'bg-emerald-900/20 border-emerald-500/50' 
                     : 'bg-red-900/20 border-red-500/50'
                 }`}>
                   <div className="flex items-center gap-3 mb-4">
                     {simulationResult.success ? (
                       <CheckCircle className="w-8 h-8 text-emerald-500" />
                     ) : (
                       <XCircle className="w-8 h-8 text-red-500" />
                     )}
                     <div>
                       <div className={`font-bold text-lg ${simulationResult.success ? 'text-emerald-400' : 'text-red-400'}`}>
                         {simulationResult.success ? 'MISSION SUCCESSFUL' : 'MISSION FAILED'}
                       </div>
                       <div className="text-xs text-gray-400 font-mono">SIMULATION LOG #88392</div>
                     </div>
                   </div>
                   
                   <div className="space-y-4 text-sm text-gray-300">
                     <div>
                       <div className="font-bold text-gray-500 text-xs uppercase mb-1">Outcome</div>
                       <p>{simulationResult.outcomeDescription}</p>
                     </div>
                     <div>
                       <div className="font-bold text-gray-500 text-xs uppercase mb-1">Damage Report</div>
                       <p className="font-mono text-xs">{simulationResult.damageReport}</p>
                     </div>
                   </div>

                   <button 
                     onClick={() => setSimulationResult(null)}
                     className="mt-6 text-sm text-gray-500 hover:text-white underline underline-offset-4"
                   >
                     Reset Simulation
                   </button>
                 </div>
               )}
             </div>

           </div>
         ) : (
           <div className="h-full flex flex-col items-center justify-center text-gray-500 bg-gray-900/50 border border-gray-800 border-dashed rounded-xl">
             <Rocket className="w-16 h-16 mb-4 opacity-20" />
             <p className="font-mono text-sm">Select a mission directive to begin.</p>
           </div>
         )}
       </div>
    </div>
  );
};

export default MissionControl;