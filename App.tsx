import React, { useState, useEffect, useMemo } from 'react';
import { AppView, Material, Mission } from './types';
import { INITIAL_MISSIONS, ACHIEVEMENTS, ELEMENTS } from './constants';
import Workbench from './components/Workbench';
import MissionControl from './components/MissionControl';
import MaterialDatabase from './components/MaterialDatabase';
import HelpModal from './components/HelpModal';
import AchievementsModal from './components/AchievementsModal';
import { playSound, setMuted, initAudio } from './utils/audio';
import { Pickaxe, LayoutDashboard, Beaker, Database, Menu, X, Rocket, HelpCircle, Trophy, Volume2, VolumeX, Terminal } from 'lucide-react';

const STORAGE_KEY = 'principia_materia_save_v1';

const COLOR_MAP: Record<string, { bg: string, text: string, shadow: string }> = {
  cyan: { bg: 'bg-cyan-500/10', text: 'text-cyan-500', shadow: 'hover:shadow-cyan-500/10' },
  purple: { bg: 'bg-purple-500/10', text: 'text-purple-500', shadow: 'hover:shadow-purple-500/10' },
  emerald: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', shadow: 'hover:shadow-emerald-500/10' },
};

interface SaveData {
    materials: Material[];
    clearanceLevel: number;
    missions: Mission[];
    unlockedAchievements: string[];
    isMuted?: boolean;
}

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [isInitialized, setIsInitialized] = useState(false);
  
  const [materials, setMaterials] = useState<Material[]>(() => {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}').materials || []; } catch { return []; }
  });
  const [clearanceLevel, setClearanceLevel] = useState<number>(() => {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}').clearanceLevel || 1; } catch { return 1; }
  });
  const [missions, setMissions] = useState<Mission[]>(() => {
      let loadedMissions: Mission[] = [];
      try {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved) {
              const parsed = JSON.parse(saved);
              if (Array.isArray(parsed.missions)) loadedMissions = parsed.missions;
          }
      } catch (e) {}
      if (loadedMissions.length < 5) return [...INITIAL_MISSIONS];
      return loadedMissions;
  });
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(() => {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}').unlockedAchievements || []; } catch { return []; }
  });
  const [muted, setMutedState] = useState<boolean>(() => {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}').isMuted || false; } catch { return false; }
  });

  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [apiKeyError, setApiKeyError] = useState(false);
  const [notification, setNotification] = useState<{title: string, msg: string} | null>(null);

  const discoveredElementCount = useMemo(() => {
      const discovered = new Set<string>();
      materials.forEach(mat => mat.composition.forEach(comp => discovered.add(comp.element.symbol)));
      return discovered.size;
  }, [materials]);

  const totalElementCount = ELEMENTS.length;
  const completedMissionCount = missions.filter(m => m.status === 'SUCCESS').length;

  useEffect(() => { if (!process.env.API_KEY) setApiKeyError(true); }, []);
  useEffect(() => { setMuted(muted); }, [muted]);

  useEffect(() => {
    let newUnlock = false;
    const newUnlockedIds = [...unlockedAchievements];
    ACHIEVEMENTS.forEach(ach => {
        if (!newUnlockedIds.includes(ach.id) && ach.condition(materials, missions, clearanceLevel)) {
            newUnlockedIds.push(ach.id);
            setNotification({ title: 'Record Updated', msg: ach.title });
            newUnlock = true;
        }
    });
    if (newUnlock) {
        setUnlockedAchievements(newUnlockedIds);
        playSound.success();
        setTimeout(() => setNotification(null), 4000);
    }
  }, [materials, missions, clearanceLevel]);

  useEffect(() => {
      const data: SaveData = { materials, clearanceLevel, missions, unlockedAchievements, isMuted: muted };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [materials, clearanceLevel, missions, unlockedAchievements, muted]);

  const handleMaterialCreated = (material: Material) => { setMaterials(prev => [...prev, material]); };
  const handleDeleteMaterial = (id: string) => { playSound.click(); setMaterials(prev => prev.filter(m => m.id !== id)); };
  const handleClearanceUpgrade = (newLevel: number) => { if (newLevel > clearanceLevel) setClearanceLevel(newLevel); };
  const handleMissionUpdate = (updatedMissions: Mission[]) => { setMissions(updatedMissions); };
  const handleResetMissions = () => { playSound.click(); setMissions([...INITIAL_MISSIONS]); };
  const handleFactoryReset = () => { if (confirm("WIPE DATA?")) { localStorage.removeItem(STORAGE_KEY); window.location.reload(); } };

  const toggleMute = (e: React.MouseEvent) => { e.stopPropagation(); const n = !muted; setMutedState(n); setMuted(n); playSound.click(); };

  const handleInitialize = async () => {
    await initAudio();
    setIsInitialized(true);
    playSound.success();
  };

  const NavItem = ({ view, icon: Icon, label }: { view: AppView; icon: any; label: string }) => (
    <button onClick={() => { playSound.click(); setCurrentView(view); setShowMobileMenu(false); }}
      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all w-full border ${currentView === view ? 'bg-cyan-900/40 text-cyan-400 border-cyan-800 shadow-lg' : 'text-gray-500 hover:text-gray-300 border-transparent hover:bg-gray-900'}`}>
      <Icon className={`w-5 h-5 ${currentView === view ? 'animate-pulse' : ''}`} />
      <span className="font-mono font-bold tracking-widest text-[10px] uppercase">{label}</span>
    </button>
  );

  const Dashboard = () => (
    <div className="p-8 max-w-7xl mx-auto animate-fade-in overflow-y-auto pb-24">
      <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div className="animate-slide-down">
          <h1 className="text-5xl lg:text-6xl font-black text-white mb-2 tracking-tighter leading-none italic">PRINCIPIA <span className="text-cyan-600">MATERIA</span></h1>
          <p className="text-gray-600 font-mono text-[10px] uppercase tracking-[0.4em]">Autonomous Engineering Unit 734 // Deep Space Operation</p>
        </div>
        <div className="bg-gray-900/50 border border-gray-800 p-4 rounded-xl backdrop-blur animate-slide-up">
          <div className="text-[10px] text-gray-500 uppercase tracking-widest mb-1 font-black">Clearance Level</div>
          <div className="text-4xl font-black font-mono text-cyan-400">LVL {clearanceLevel}</div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {[
          { view: AppView.DATABASE, label: 'Stored Materials', val: materials.length, desc: 'Classified Patterns', color: 'cyan', icon: Database },
          { view: AppView.WORKBENCH, label: 'Molecular Bay', val: 'OPEN', desc: 'Synthesize New Compounds', color: 'purple', icon: Beaker },
          { view: AppView.MISSIONS, label: 'Operations', val: completedMissionCount, desc: 'Success Rate', color: 'emerald', icon: Rocket },
        ].map((card, i) => {
          const colors = COLOR_MAP[card.color as keyof typeof COLOR_MAP];
          return (
            <button key={i} onClick={() => { playSound.click(); setCurrentView(card.view); }}
              onMouseEnter={() => playSound.hover()}
              className={`bg-gray-900/80 border border-gray-800 p-8 rounded-2xl relative overflow-hidden group text-left transition-all hover:border-cyan-500 hover:shadow-2xl animate-slide-up ${colors.shadow}`}
              style={{ animationDelay: `${i * 0.1}s` }}>
              <div className={`absolute -right-4 -top-4 w-32 h-32 ${colors.bg} rounded-full blur-3xl group-hover:scale-150 transition-transform`}></div>
              <card.icon className={`w-8 h-8 ${colors.text} mb-4 group-hover:scale-110 transition-transform`} />
              <h3 className="text-gray-500 font-black text-[10px] uppercase tracking-[0.2em] mb-2">{card.label}</h3>
              <div className="text-5xl font-black text-white mb-2 tracking-tighter">{card.val}</div>
              <p className="text-xs text-gray-400 font-light">{card.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
          <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-8 backdrop-blur animate-slide-up" style={{animationDelay:'0.3s'}}>
              <h3 className="text-white font-black text-xs uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                  <Database className="w-4 h-4 text-purple-500" /> Progression Log
              </h3>
              <div className="space-y-8">
                  <div>
                      <div className="flex justify-between text-[10px] mb-2 font-black uppercase tracking-widest">
                          <span className="text-gray-500">Atomic Discovery</span>
                          <span className="text-white">{discoveredElementCount} / {totalElementCount} Elements</span>
                      </div>
                      <div className="h-1 bg-gray-950 rounded-full overflow-hidden border border-gray-900">
                          <div className="h-full bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.8)] transition-all duration-1000" style={{ width: `${(discoveredElementCount / totalElementCount) * 100}%` }}></div>
                      </div>
                  </div>
                   <div>
                      <div className="flex justify-between text-[10px] mb-2 font-black uppercase tracking-widest">
                          <span className="text-gray-500">Sector Control</span>
                          <span className="text-white">{completedMissionCount} / {missions.length} Sectors</span>
                      </div>
                      <div className="h-1 bg-gray-950 rounded-full overflow-hidden border border-gray-900">
                          <div className="h-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)] transition-all duration-1000" style={{ width: `${(completedMissionCount / missions.length) * 100}%` }}></div>
                      </div>
                  </div>
              </div>
          </div>
          <button onClick={() => { playSound.click(); setShowAchievements(true); }}
              onMouseEnter={() => playSound.hover()}
              className="bg-gray-900/50 border border-gray-800 rounded-2xl p-8 text-left hover:border-yellow-600 transition-all group relative overflow-hidden animate-slide-up" style={{animationDelay:'0.4s'}}>
               <h3 className="text-white font-black text-xs uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-yellow-500" /> Records
              </h3>
              <div className="flex items-end gap-3 mb-6 relative z-10">
                  <span className="text-6xl font-black text-white italic">{unlockedAchievements.length}</span>
                  <span className="text-[10px] text-gray-500 mb-2 font-black uppercase tracking-widest">/ {ACHIEVEMENTS.length} Records</span>
              </div>
              <div className="flex gap-2 overflow-hidden opacity-40 group-hover:opacity-100 transition-opacity">
                  {ACHIEVEMENTS.filter(a => unlockedAchievements.includes(a.id)).slice(0, 8).map(ach => (
                      <div key={ach.id} className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center text-yellow-500 border border-yellow-500/20">
                          <ach.icon className="w-5 h-5" />
                      </div>
                  ))}
              </div>
          </button>
      </div>
    </div>
  );

  if (apiKeyError) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6 font-mono">
        <div className="bg-red-950/20 border border-red-900 p-10 rounded-2xl max-w-md text-center shadow-2xl">
          <Terminal className="w-16 h-16 text-red-500 mx-auto mb-6 animate-pulse" />
          <h2 className="text-2xl font-black text-red-500 mb-4 uppercase tracking-tighter italic">Comms Link Severed</h2>
          <p className="text-gray-400 text-sm leading-relaxed mb-6">UNABLE TO REACH GEMINI CORE. VERIFY ENVIRONMENT API_KEY CREDENTIALS.</p>
        </div>
      </div>
    );
  }

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.1),transparent)]"></div>
        <button 
          onClick={handleInitialize}
          className="group relative z-10 bg-gray-950 border-2 border-cyan-500/50 px-12 py-6 rounded-2xl hover:border-cyan-400 transition-all hover:shadow-[0_0_50px_rgba(6,182,212,0.2)] animate-slide-up"
        >
          <h2 className="text-cyan-400 font-black text-2xl tracking-[0.3em] uppercase italic group-hover:scale-105 transition-transform">Initialize System</h2>
          <p className="text-gray-500 font-mono text-[10px] uppercase mt-4 tracking-widest">Connect to Engineering Unit 734</p>
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-black text-gray-100 overflow-hidden font-sans selection:bg-cyan-500/30 relative">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex w-64 flex-col bg-gray-950 border-r border-gray-900 z-30 shrink-0">
        <div className="p-8 border-b border-gray-900 flex justify-between items-center">
          <div className="font-mono text-3xl font-black italic tracking-tighter text-white">P<span className="text-cyan-500">M</span></div>
          <button onClick={toggleMute} className="text-gray-600 hover:text-white transition-colors p-2">
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
        <nav className="flex-1 p-6 space-y-4">
          <NavItem view={AppView.DASHBOARD} icon={LayoutDashboard} label="Dashboard" />
          <NavItem view={AppView.WORKBENCH} icon={Pickaxe} label="Workbench" />
          <NavItem view={AppView.DATABASE} icon={Database} label="Library" />
          <NavItem view={AppView.MISSIONS} icon={Rocket} label="Operations" />
        </nav>
        <div className="p-6 border-t border-gray-900">
           <button onClick={() => { playSound.click(); setShowHelp(true); }}
             className="w-full flex items-center justify-center gap-3 p-3 rounded-xl border border-gray-800 text-gray-500 hover:text-white hover:border-gray-600 transition-all uppercase font-black text-[10px] tracking-[0.2em]">
             <HelpCircle className="w-4 h-4" /> MANUAL
           </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-gray-950 border-b border-gray-900 flex items-center justify-between px-6 z-[60]">
        <div className="font-mono text-2xl font-black italic tracking-tighter">P<span className="text-cyan-500">M</span></div>
        <div className="flex items-center gap-6">
          <button onClick={toggleMute} className="text-gray-500 p-2">
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button onClick={() => setShowMobileMenu(true)} className="text-gray-300 p-2">
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {showMobileMenu && (
        <div className="lg:hidden fixed inset-0 bg-black/95 backdrop-blur-2xl z-[100] flex flex-col p-8 animate-fade-in">
          <div className="flex justify-between items-center mb-12">
             <div className="font-mono text-3xl font-black italic tracking-tighter">P<span className="text-cyan-500">M</span></div>
             <button onClick={() => setShowMobileMenu(false)} className="text-white p-3 bg-gray-900 rounded-full">
                <X className="w-6 h-6" />
             </button>
          </div>
          <div className="space-y-6">
            <NavItem view={AppView.DASHBOARD} icon={LayoutDashboard} label="Dashboard" />
            <NavItem view={AppView.WORKBENCH} icon={Pickaxe} label="Workbench" />
            <NavItem view={AppView.DATABASE} icon={Database} label="Library" />
            <NavItem view={AppView.MISSIONS} icon={Rocket} label="Operations" />
          </div>
          <div className="mt-auto py-8 border-t border-gray-800 flex justify-between items-center">
              <button onClick={() => { setShowHelp(true); setShowMobileMenu(false); }} className="text-gray-500 font-mono text-[10px] uppercase tracking-widest">Manual</button>
              <div className="text-gray-700 font-mono text-[10px]">UNIT 734 // ONLINE</div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 relative flex flex-col overflow-hidden bg-black pt-16 lg:pt-0">
        <div className="relative z-10 flex-1 flex flex-col overflow-hidden">
            {currentView === AppView.DASHBOARD && <div className="flex-1 overflow-auto"><Dashboard /></div>}
            {currentView === AppView.WORKBENCH && <div className="flex-1 overflow-auto"><Workbench onMaterialCreated={handleMaterialCreated} clearanceLevel={clearanceLevel} /></div>}
            {currentView === AppView.DATABASE && <div className="flex-1 overflow-auto"><MaterialDatabase materials={materials} onDelete={handleDeleteMaterial} /></div>}
            {currentView === AppView.MISSIONS && <div className="flex-1 h-full overflow-hidden">
              <MissionControl materials={materials} onMissionSuccess={handleClearanceUpgrade} clearanceLevel={clearanceLevel} missions={missions} onUpdateMissions={handleMissionUpdate} onResetMissions={handleResetMissions} />
            </div>}
        </div>
      </main>

      {notification && (
          <div className="fixed top-20 lg:top-8 left-1/2 -translate-x-1/2 z-[100] animate-slide-down pointer-events-none">
              <div className="bg-gray-900/95 backdrop-blur border-b-2 border-yellow-500 px-8 py-4 rounded-xl shadow-2xl flex items-center gap-6 pointer-events-auto">
                  <div className="bg-yellow-500/20 p-3 rounded-full text-yellow-500"><Trophy className="w-6 h-6" /></div>
                  <div>
                      <div className="text-[10px] text-yellow-500 font-black uppercase tracking-[0.4em] mb-1">Signal Received</div>
                      <div className="text-white font-black text-lg italic tracking-tight">{notification.msg}</div>
                  </div>
              </div>
          </div>
      )}

      {showHelp && <HelpModal onClose={() => { playSound.click(); setShowHelp(false); }} onFactoryReset={handleFactoryReset} />}
      {showAchievements && <AchievementsModal achievements={ACHIEVEMENTS} unlockedIds={unlockedAchievements} onClose={() => { playSound.click(); setShowAchievements(false); }} />}
    </div>
  );
};

export default App;