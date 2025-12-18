import React from 'react';
import { X, HelpCircle, Pickaxe, Rocket, AlertOctagon } from 'lucide-react';

interface HelpModalProps {
  onClose: () => void;
  onFactoryReset?: () => void;
}

const HelpModal: React.FC<HelpModalProps> = ({ onClose, onFactoryReset }) => {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-gray-900 border border-gray-700 rounded-xl max-w-2xl w-full p-6 relative shadow-[0_0_50px_rgba(0,0,0,0.8)]">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors">
          <X className="w-6 h-6" />
        </button>
        
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
          <HelpCircle className="text-cyan-500" /> Operational Manual
        </h2>
        
        <div className="space-y-8 text-gray-300 font-light overflow-y-auto max-h-[60vh] pr-2">
          <section>
            <h3 className="text-cyan-400 font-mono font-bold uppercase text-sm mb-2 tracking-widest border-b border-gray-800 pb-1">Objective</h3>
            <p className="text-sm leading-relaxed">
              You are an autonomous engineering unit. Your goal is to synthesize materials capable of surviving extreme environments to fulfill sector directives.
              Use real-world physics intuition (e.g., Titanium is strong, Carbon is versatile) to solve engineering challenges.
            </p>
          </section>

          <section>
            <h3 className="text-cyan-400 font-mono font-bold uppercase text-sm mb-4 tracking-widest border-b border-gray-800 pb-1">Workflow</h3>
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="bg-gray-800 p-2 rounded-lg h-fit text-cyan-400"><Pickaxe className="w-5 h-5"/></div>
                <div>
                  <h4 className="font-bold text-white text-sm">1. Workbench</h4>
                  <p className="text-xs text-gray-400 mt-1">
                    Select elements and structure types to synthesize new materials. The AI will analyze your composition and determine its stats (Strength, Heat Resistance, etc.).
                    Save successful experiments to your library.
                  </p>
                </div>
              </div>

               <div className="flex gap-4">
                <div className="bg-gray-800 p-2 rounded-lg h-fit text-emerald-400"><Rocket className="w-5 h-5"/></div>
                <div>
                  <h4 className="font-bold text-white text-sm">2. Mission Control</h4>
                  <p className="text-xs text-gray-400 mt-1">
                    Select a directive to view its hazards. Choose a material from your library that counters those hazards.
                    For example, use high <span className="text-gray-300">Thermal Resistance</span> for solar missions.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-gray-950/50 p-4 rounded border border-gray-800">
             <h3 className="text-gray-400 font-mono font-bold uppercase text-xs mb-2">Chemist's Quick Reference</h3>
             <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-500">
               <li className="flex items-center gap-2"><span className="w-1 h-1 bg-cyan-500 rounded-full"></span> <strong>Iron (Fe)</strong>: Heavy, strong base metal.</li>
               <li className="flex items-center gap-2"><span className="w-1 h-1 bg-cyan-500 rounded-full"></span> <strong>Titanium (Ti)</strong>: Lightweight strength.</li>
               <li className="flex items-center gap-2"><span className="w-1 h-1 bg-cyan-500 rounded-full"></span> <strong>Tungsten (W)</strong>: Extreme heat resistance.</li>
               <li className="flex items-center gap-2"><span className="w-1 h-1 bg-cyan-500 rounded-full"></span> <strong>Carbon (C)</strong>: Additive for hardness.</li>
               <li className="flex items-center gap-2"><span className="w-1 h-1 bg-cyan-500 rounded-full"></span> <strong>Gold (Au)</strong>: Conductivity & corrosion resistance.</li>
             </ul>
          </section>
        </div>

        <div className="mt-8 pt-4 border-t border-gray-800 flex justify-between items-center">
          {onFactoryReset && (
              <button 
                onClick={onFactoryReset} 
                className="text-red-500 text-xs font-mono uppercase hover:underline flex items-center gap-1"
                title="Wipe Save Data and Reload"
              >
                  <AlertOctagon className="w-3 h-3" /> Factory Reset
              </button>
          )}
          <button onClick={onClose} className="px-6 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded font-mono text-sm transition-colors">
            ACKNOWLEDGE
          </button>
        </div>
      </div>
    </div>
  );
};

export default HelpModal;