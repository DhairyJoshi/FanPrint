import { Sliders, VolumeX, Zap } from 'lucide-react';

interface DNAControlPanelProps {
  userProfile: {
    username: string;
    display_name: string;
    dna: {
      tactics: number;
      players: number;
      controversy: number;
      comedy: number;
      fantasy: number;
      narrative: number;
    };
    secondary: {
      intensity: number;
      freshness_tolerance: number;
    };
    muted_traits: string[];
    boosted_traits: string[];
  };
  onUpdateDNA: (updatedProfile: any) => void;
}

export const DNAControlPanel: React.FC<DNAControlPanelProps> = ({ userProfile, onUpdateDNA }) => {
  const { dna, secondary, muted_traits, boosted_traits } = userProfile;

  const handleSliderChange = (dimension: string, value: number) => {
    const updatedDna = { ...dna, [dimension]: value };
    onUpdateDNA({
      ...userProfile,
      dna: updatedDna
    });
  };

  const handleSecondarySliderChange = (axis: string, value: number) => {
    const updatedSecondary = { ...secondary, [axis]: value };
    onUpdateDNA({
      ...userProfile,
      secondary: updatedSecondary
    });
  };

  const toggleMutedTrait = (trait: string) => {
    let newMuted = [...muted_traits];
    if (newMuted.includes(trait)) {
      newMuted = newMuted.filter(t => t !== trait);
    } else {
      newMuted.push(trait);
      // Remove from boosted if it was boosted
      toggleBoosted(trait, true); 
    }
    onUpdateDNA({
      ...userProfile,
      muted_traits: newMuted
    });
  };

  const toggleBoosted = (trait: string, forceRemove = false) => {
    let newBoosted = [...boosted_traits];
    if (newBoosted.includes(trait) || forceRemove) {
      newBoosted = newBoosted.filter(t => t !== trait);
    } else {
      newBoosted.push(trait);
      // Remove from muted if it was muted
      toggleMutedTrait(trait);
      return;
    }
    onUpdateDNA({
      ...userProfile,
      boosted_traits: newBoosted
    });
  };

  const applyPreset = (presetType: string) => {
    if (presetType === 'mute_controversy') {
      const isMuted = muted_traits.includes('controversy');
      let newMuted = [...muted_traits];
      if (isMuted) {
        newMuted = newMuted.filter(t => t !== 'controversy');
      } else {
        newMuted.push('controversy');
      }
      onUpdateDNA({ ...userProfile, muted_traits: newMuted });
    } else if (presetType === 'boost_comedy') {
      const isBoosted = boosted_traits.includes('comedy');
      let newBoosted = [...boosted_traits];
      if (isBoosted) {
        newBoosted = newBoosted.filter(t => t !== 'comedy');
      } else {
        newBoosted.push('comedy');
      }
      onUpdateDNA({ ...userProfile, boosted_traits: newBoosted });
    } else if (presetType === 'deep_dive') {
      onUpdateDNA({
        ...userProfile,
        dna: {
          tactics: 0.95,
          fantasy: 0.90,
          players: 0.5,
          narrative: 0.4,
          comedy: 0.1,
          controversy: 0.1
        },
        secondary: {
          intensity: 0.90,
          freshness_tolerance: 0.30
        },
        muted_traits: ['comedy', 'controversy'],
        boosted_traits: ['tactics']
      });
    } else if (presetType === 'reset') {
      onUpdateDNA({
        ...userProfile,
        dna: {
          tactics: 0.5,
          players: 0.5,
          controversy: 0.5,
          comedy: 0.5,
          fantasy: 0.5,
          narrative: 0.5
        },
        secondary: {
          intensity: 0.5,
          freshness_tolerance: 0.5
        },
        muted_traits: [],
        boosted_traits: []
      });
    }
  };

  const dimensions = [
    { key: 'tactics', label: 'Tactics', color: 'bg-brand-purple' },
    { key: 'players', label: 'Players', color: 'bg-indigo-500' },
    { key: 'controversy', label: 'Controversy', color: 'bg-red-500' },
    { key: 'comedy', label: 'Comedy', color: 'bg-yellow-500' },
    { key: 'fantasy', label: 'Fantasy', color: 'bg-brand-cyan' },
    { key: 'narrative', label: 'Narrative', color: 'bg-pink-500' }
  ] as const;

  return (
    <div className="glass-panel p-5 rounded-2xl border border-dark-border text-left relative overflow-hidden flex flex-col gap-5">
      <div className="flex items-center gap-2 border-b border-dark-border pb-3">
        <Sliders className="w-5 h-5 text-brand-purple" />
        <h3 className="text-sm font-bold text-gray-200 uppercase tracking-wider">Manual DNA Control</h3>
      </div>

      {/* Primary DNA Dimensions */}
      <div className="flex flex-col gap-4">
        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Affinities</span>
        {dimensions.map((dim) => {
          const val = dna[dim.key] || 0;
          const isMuted = muted_traits.includes(dim.key);
          const isBoosted = boosted_traits.includes(dim.key);

          return (
            <div key={dim.key} className={`flex flex-col gap-1.5 p-2 rounded-lg border border-transparent transition-all ${isMuted ? 'opacity-40 bg-red-950/5' : isBoosted ? 'bg-brand-purple/5 border-brand-purple/20' : ''}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-300">{dim.label}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-brand-cyan">{(val * 100).toFixed(0)}%</span>
                  {/* Quick toggle shortcuts */}
                  <button 
                    onClick={() => toggleMutedTrait(dim.key)}
                    title={isMuted ? "Unmute" : "Mute category"}
                    className={`p-1 rounded text-[10px] uppercase font-mono tracking-wider border transition-colors ${isMuted ? 'bg-red-950 border-red-500 text-red-400' : 'bg-transparent border-white/10 hover:border-red-500/50 text-gray-400'}`}
                  >
                    Mute
                  </button>
                  <button 
                    onClick={() => toggleBoosted(dim.key)}
                    title={isBoosted ? "Remove Boost" : "Boost category"}
                    className={`p-1 rounded text-[10px] uppercase font-mono tracking-wider border transition-colors ${isBoosted ? 'bg-purple-950 border-purple-500 text-purple-300' : 'bg-transparent border-white/10 hover:border-purple-500/50 text-gray-400'}`}
                  >
                    Boost
                  </button>
                </div>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={val * 100}
                disabled={isMuted}
                onChange={(e) => handleSliderChange(dim.key, parseFloat(e.target.value) / 100)}
                className={`w-full h-1 bg-black/40 rounded-lg appearance-none cursor-pointer accent-brand-purple ${isMuted ? 'opacity-30 cursor-not-allowed' : ''}`}
              />
            </div>
          );
        })}
      </div>

      {/* Secondary Axes */}
      <div className="flex flex-col gap-4 border-t border-dark-border pt-4">
        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Secondary Axes</span>
        
        {/* Intensity */}
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-gray-300">Content Intensity</span>
            <span className="text-gray-400 font-mono">{(secondary.intensity * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={secondary.intensity * 100}
            onChange={(e) => handleSecondarySliderChange('intensity', parseFloat(e.target.value) / 100)}
            className="w-full h-1 bg-black/40 rounded-lg appearance-none cursor-pointer accent-brand-cyan"
          />
          <div className="flex justify-between text-[10px] text-gray-500 font-mono">
            <span>Light (Snacks)</span>
            <span>Dense (Analytics)</span>
          </div>
        </div>

        {/* Freshness Tolerance */}
        <div className="flex flex-col gap-1.5 mt-2">
          <div className="flex justify-between text-xs">
            <span className="text-gray-300">Freshness Preference</span>
            <span className="text-gray-400 font-mono">{(secondary.freshness_tolerance * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={secondary.freshness_tolerance * 100}
            onChange={(e) => handleSecondarySliderChange('freshness_tolerance', parseFloat(e.target.value) / 100)}
            className="w-full h-1 bg-black/40 rounded-lg appearance-none cursor-pointer accent-brand-cyan"
          />
          <div className="flex justify-between text-[10px] text-gray-500 font-mono">
            <span>Evergreen Recaps</span>
            <span>Live Breaking News</span>
          </div>
        </div>
      </div>

      {/* Quick Tune Controls */}
      <div className="flex flex-col gap-3 border-t border-dark-border pt-4">
        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Quick Tune Controls</span>
        
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => applyPreset('mute_controversy')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold border transition-all ${muted_traits.includes('controversy') ? 'bg-red-950 border-red-500 text-red-400 glow-red' : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'}`}
          >
            <VolumeX className="w-3.5 h-3.5" />
            {muted_traits.includes('controversy') ? 'Unmute Controversy' : 'Mute Controversy'}
          </button>
          
          <button
            onClick={() => applyPreset('boost_comedy')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold border transition-all ${boosted_traits.includes('comedy') ? 'bg-yellow-950/40 border-yellow-500 text-yellow-400' : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'}`}
          >
            <Zap className="w-3.5 h-3.5" />
            {boosted_traits.includes('comedy') ? 'De-boost Comedy' : 'Boost Comedy'}
          </button>

          <button
            onClick={() => applyPreset('deep_dive')}
            className="col-span-2 flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold bg-brand-purple/20 border border-brand-purple/30 text-brand-purple hover:bg-brand-purple/35 transition-all"
          >
            <Sliders className="w-3.5 h-3.5" />
            Deep-Dive Analytics Mode
          </button>

          <button
            onClick={() => applyPreset('reset')}
            className="col-span-2 flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold bg-white/5 border border-white/10 text-gray-400 hover:bg-white/10 hover:text-white transition-all"
          >
            Reset DNA to Neutral (50%)
          </button>
        </div>
      </div>
    </div>
  );
};
