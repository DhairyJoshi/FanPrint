import React, { useState, useRef, useEffect } from 'react';
import { Trophy, Compass, User, LogOut, ChevronDown, VolumeX } from 'lucide-react';

const TRAITS = ['tactics', 'players', 'controversy', 'comedy', 'fantasy', 'narrative'] as const;
const TRAIT_LABELS: Record<string, string> = {
  tactics: 'Tactics',
  players: 'Players',
  controversy: 'Controversy',
  comedy: 'Comedy',
  fantasy: 'Fantasy',
  narrative: 'Narrative',
};

interface HeaderProps {
  displayName: string;
  onLogout: () => void;
  activeContext: {
    match_name: string;
    status: string;
    phase: string;
    event_description: string;
  } | null;
  activeTab: 'feed' | 'profile';
  setActiveTab: (tab: 'feed' | 'profile') => void;
  mutedTraits: string[];
  onToggleMute: (trait: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  displayName, 
  onLogout, 
  activeContext,
  activeTab,
  setActiveTab,
  mutedTraits,
  onToggleMute,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showMutePanel, setShowMutePanel] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowMutePanel(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="glass-panel border-b border-dark-border w-full py-4 px-6 flex items-center justify-between gap-4 z-20 sticky top-0 rounded-b-2xl">
      {/* Clickable Logo */}
      <div 
        onClick={() => setActiveTab('feed')}
        className="flex items-center gap-3 cursor-pointer hover:opacity-85 active:scale-[0.98] transition-all select-none"
        title="Go to Match Feed"
      >
        <div className="p-2 bg-zinc-900 border border-zinc-800 rounded-lg">
          <Trophy className="w-5 h-5 text-brand-purple" />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-wider text-white m-0 py-0 leading-none">FANPRINT</h1>
          <p className="text-[10px] text-gray-400 font-mono mt-1 tracking-widest uppercase">Personalization Engine</p>
        </div>
      </div>

      {/* Live Match Context Panel */}
      {activeContext && (
        <div className="hidden lg:flex items-center gap-3 bg-zinc-900/80 border border-zinc-800 px-4 py-2 rounded-xl text-left max-w-md">
          <div className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-gray-400 tracking-wider uppercase">Live Context</span>
              <span className="text-[9px] bg-zinc-800 border border-zinc-700 text-zinc-300 px-1.5 py-0.2 rounded font-mono uppercase">
                {activeContext.phase}
              </span>
            </div>
            <p className="text-xs text-gray-300 font-medium truncate max-w-[200px]">{activeContext.event_description}</p>
          </div>
        </div>
      )}

      {/* User Dropdown */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => { setIsOpen(!isOpen); setShowMutePanel(false); }}
          className="flex items-center gap-2 bg-zinc-900/80 hover:bg-zinc-800 hover:text-white border border-zinc-800 hover:border-zinc-700 px-3.5 py-2 rounded-xl text-left cursor-pointer transition-all select-none"
        >
          <div className="relative flex h-2 w-2">
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </div>
          <span className="text-xs text-gray-300 flex items-center gap-1">
            Logged in as <strong className="text-white font-semibold max-w-[120px] truncate" title={displayName}>{displayName}</strong>
          </span>
          {mutedTraits.length > 0 && (
            <span className="bg-orange-500/20 text-orange-300 text-[9px] font-bold px-1.5 py-0.5 rounded border border-orange-500/30">
              {mutedTraits.length} muted
            </span>
          )}
          <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-56 bg-zinc-900 border border-zinc-800 rounded-xl shadow-xl py-1.5 z-30">
            {/* Navigation items */}
            <button
              onClick={() => { setActiveTab('feed'); setIsOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer text-left ${
                activeTab === 'feed' ? 'text-brand-purple' : 'text-zinc-300'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-zinc-400" />
              Match Feed
            </button>
            
            <button
              onClick={() => { setActiveTab('profile'); setIsOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer text-left ${
                activeTab === 'profile' ? 'text-brand-purple' : 'text-zinc-300'
              }`}
            >
              <User className="w-3.5 h-3.5 text-zinc-400" />
              Fan Profile
            </button>

            <div className="border-t border-zinc-800 my-1"></div>

            {/* Mute Traits section */}
            <button
              onClick={() => setShowMutePanel(!showMutePanel)}
              className="w-full flex items-center justify-between gap-2.5 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer text-left"
            >
              <span className="flex items-center gap-2.5">
                <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
                Mute Topics
              </span>
              <ChevronDown className={`w-3 h-3 text-zinc-500 transition-transform ${showMutePanel ? 'rotate-180' : ''}`} />
            </button>

            {showMutePanel && (
              <div className="px-3 pb-2 flex flex-wrap gap-1.5">
                {TRAITS.map((trait) => {
                  const isMuted = mutedTraits.includes(trait);
                  return (
                    <button
                      key={trait}
                      onClick={() => onToggleMute(trait)}
                      className={`text-[10px] px-2.5 py-1 rounded-lg font-semibold transition-all border cursor-pointer ${
                        isMuted
                          ? 'bg-orange-500/20 border-orange-500/40 text-orange-300'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                      }`}
                    >
                      {isMuted ? '🔇' : '🔊'} {TRAIT_LABELS[trait]}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="border-t border-zinc-800 my-1"></div>
            
            <button
              onClick={() => { onLogout(); setIsOpen(false); }}
              className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-400 hover:bg-zinc-800 hover:text-red-300 transition-colors cursor-pointer text-left"
            >
              <LogOut className="w-3.5 h-3.5 text-red-400/80" />
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
