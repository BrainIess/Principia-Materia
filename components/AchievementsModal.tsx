import React, { useState, useMemo } from 'react';
import { Achievement } from '../types';
import { X, Search, Trophy, Lock, Unlock, Filter } from 'lucide-react';

interface AchievementsModalProps {
  achievements: Achievement[];
  unlockedIds: string[];
  onClose: () => void;
}

const AchievementsModal: React.FC<AchievementsModalProps> = ({ achievements, unlockedIds, onClose }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'UNLOCKED' | 'LOCKED'>('ALL');

  const filtered = useMemo(() => {
    return achievements.filter(ach => {
        const matchesSearch = ach.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                              ach.description.toLowerCase().includes(searchTerm.toLowerCase());
        const isUnlocked = unlockedIds.includes(ach.id);
        
        if (filter === 'UNLOCKED' && !isUnlocked) return false;
        if (filter === 'LOCKED' && isUnlocked) return false;
        
        return matchesSearch;
    });
  }, [achievements, unlockedIds, searchTerm, filter]);

  const progress = Math.round((unlockedIds.length / achievements.length) * 100);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-md animate-fade-in p-4 md:p-8">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-6xl h-[90vh] flex flex-col shadow-2xl overflow-hidden relative">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gray-900/50">
            <div>
                <h2 className="text-3xl font-black text-white flex items-center gap-3">
                    <Trophy className="text-yellow-500 w-8 h-8" /> 
                    Hall of Achievements
                </h2>
                <div className="flex items-center gap-4 mt-2">
                    <div className="w-64 h-2 bg-gray-800 rounded-full overflow-hidden">
                        <div className="h-full bg-yellow-500 transition-all duration-1000" style={{ width: `${progress}%` }}></div>
                    </div>
                    <span className="text-yellow-500 font-mono font-bold">{unlockedIds.length} / {achievements.length} ({progress}%)</span>
                </div>
            </div>
            
            <button onClick={onClose} className="absolute top-4 right-4 md:static p-2 hover:bg-gray-800 rounded-full transition-colors text-gray-400 hover:text-white">
                <X className="w-8 h-8" />
            </button>
        </div>

        {/* Controls */}
        <div className="p-4 border-b border-gray-800 bg-gray-900/30 flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                <input 
                    type="text" 
                    placeholder="Search achievements..." 
                    className="w-full bg-gray-950 border border-gray-800 rounded-lg pl-10 pr-4 py-2 text-sm focus:border-cyan-500 outline-none transition-colors"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <div className="flex bg-gray-950 rounded-lg p-1 border border-gray-800 shrink-0">
                {(['ALL', 'UNLOCKED', 'LOCKED'] as const).map(f => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-4 py-1.5 rounded text-xs font-bold transition-all ${filter === f ? 'bg-gray-800 text-white shadow' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                        {f}
                    </button>
                ))}
            </div>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-gray-950/80">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filtered.map(ach => {
                    const isUnlocked = unlockedIds.includes(ach.id);
                    return (
                        <div 
                            key={ach.id}
                            className={`p-4 rounded-xl border flex gap-4 items-start relative overflow-hidden group transition-all duration-300 ${
                                isUnlocked 
                                ? 'bg-yellow-900/10 border-yellow-500/30 hover:bg-yellow-900/20' 
                                : 'bg-gray-900/50 border-gray-800 opacity-60 hover:opacity-80'
                            }`}
                        >
                            <div className={`p-3 rounded-lg shrink-0 ${isUnlocked ? 'bg-yellow-500/20 text-yellow-500' : 'bg-gray-800 text-gray-600'}`}>
                                <ach.icon className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className={`font-bold mb-1 ${isUnlocked ? 'text-yellow-100' : 'text-gray-400'}`}>{ach.title}</h3>
                                <p className="text-xs text-gray-500 leading-snug">{ach.description}</p>
                                <div className="mt-3 text-[10px] font-mono tracking-wider flex items-center gap-1">
                                    {isUnlocked ? (
                                        <span className="text-emerald-500 flex items-center gap-1"><Unlock className="w-3 h-3" /> UNLOCKED</span>
                                    ) : (
                                        <span className="text-gray-600 flex items-center gap-1"><Lock className="w-3 h-3" /> LOCKED</span>
                                    )}
                                </div>
                            </div>
                            {isUnlocked && <div className="absolute -top-10 -right-10 w-24 h-24 bg-yellow-500/10 rounded-full blur-2xl group-hover:bg-yellow-500/20 transition-all"></div>}
                        </div>
                    );
                })}
                
                {filtered.length === 0 && (
                    <div className="col-span-full py-20 text-center text-gray-500">
                        No achievements found matching criteria.
                    </div>
                )}
            </div>
        </div>

      </div>
    </div>
  );
};

export default AchievementsModal;