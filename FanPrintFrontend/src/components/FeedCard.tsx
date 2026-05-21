import React, { useState, useEffect } from 'react';
import { Play, Share2, Heart, EyeOff, HelpCircle, Zap } from 'lucide-react';

interface FeedCardProps {
  cardData: {
    item: {
      id: number;
      title: string;
      description: string;
      format: string;
      media_url: string;
      media_type: string;
      weights: {
        tactics: number;
        players: number;
        controversy: number;
        comedy: number;
        fantasy: number;
        narrative: number;
      };
      entities: string[];
      timing: string;
      created_at: string;
      quality_score: number;
      social_lift: number;
    };
    score: number;
    breakdown: {
      dna_match: number;
      context_match: number;
      recency: number;
      quality: number;
      social_lift: number;
      fatigue: number;
      intensity_penalty: number;
    };
    explain_label: string;
  };
  onEvent: (contentId: number, eventType: string, duration?: number) => void;
  onBoostTrait?: (trait: string) => void;
}

const TRAIT_LABELS: Record<string, string> = {
  tactics: 'Tactics',
  players: 'Players',
  controversy: 'Controversy',
  comedy: 'Comedy',
  fantasy: 'Fantasy',
  narrative: 'Narrative',
};

const TRAIT_COLORS: Record<string, string> = {
  tactics: '#6366f1',
  players: '#0ea5e9',
  controversy: '#f43f5e',
  comedy: '#f59e0b',
  fantasy: '#10b981',
  narrative: '#a78bfa',
};

export const FeedCard: React.FC<FeedCardProps> = ({ cardData, onEvent, onBoostTrait }) => {
  const { item, score, breakdown, explain_label } = cardData;
  const [hasLiked, setHasLiked] = useState(false);
  const [hasShared, setHasShared] = useState(false);
  const [hasHidden, setHasHidden] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const [boostedTrait, setBoostedTrait] = useState<string | null>(null);
  
  // Poll state
  const [selectedPollOption, setSelectedPollOption] = useState<number | null>(null);
  const [pollVotes, setPollVotes] = useState([64, 36]);
  
  // Video player state
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoCompleted, setVideoCompleted] = useState(false);

  // Dominant trait for quick-boost
  const dominantTrait = Object.entries(item.weights).reduce(
    (best, [trait, val]) => (val > best[1] ? [trait, val] : best),
    ['general', 0]
  )[0];

  // Measure dwell time
  useEffect(() => {
    const startTime = Date.now();
    return () => {
      const endTime = Date.now();
      const dwellSeconds = (endTime - startTime) / 1000;
      if (dwellSeconds > 2 && !hasHidden) {
        onEvent(item.id, 'dwell_time', Math.min(60, Math.round(dwellSeconds)));
      }
    };
  }, [item.id, hasHidden]);

  // Video progress timer simulation
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isVideoPlaying && videoProgress < 100) {
      interval = setInterval(() => {
        setVideoProgress((prev) => {
          const next = prev + 10;
          if (next >= 75 && prev < 75) {
            onEvent(item.id, 'completion', 75);
          }
          if (next >= 100) {
            clearInterval(interval);
            setIsVideoPlaying(false);
            setVideoCompleted(true);
            onEvent(item.id, 'completion', 100);
            return 100;
          }
          return next;
        });
      }, 500);
    }
    return () => clearInterval(interval);
  }, [isVideoPlaying, videoProgress]);

  if (hasHidden) return null;

  const handleCardClick = () => onEvent(item.id, 'click');

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newLiked = !hasLiked;
    setHasLiked(newLiked);
    if (newLiked) onEvent(item.id, 'react', 1.0);
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHasShared(true);
    onEvent(item.id, 'share');
    setTimeout(() => setHasShared(false), 2000);
  };

  const handleHide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHasHidden(true);
    onEvent(item.id, 'hide');
  };

  const handlePollVote = (optionIndex: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedPollOption !== null) return;
    setSelectedPollOption(optionIndex);
    const newVotes = [...pollVotes];
    newVotes[optionIndex] += 1;
    setPollVotes(newVotes);
    onEvent(item.id, 'react', 1.0);
  };

  const startVideoPlayback = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsVideoPlaying(true);
    setVideoProgress(0);
    setVideoCompleted(false);
    onEvent(item.id, 'click');
  };

  const handleBoost = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (dominantTrait === 'general' || !onBoostTrait) return;
    setBoostedTrait(dominantTrait);
    onBoostTrait(dominantTrait);
    setTimeout(() => setBoostedTrait(null), 3000);
  };

  const renderMedia = () => {
    if (item.media_type === 'tactics_board') {
      return (
        <div className="w-full h-44 bg-emerald-950/40 rounded-xl relative flex items-center justify-center overflow-hidden border border-emerald-500/20 mb-3 select-none">
          <svg width="220" height="160" viewBox="0 0 220 160" className="opacity-90">
            <ellipse cx="110" cy="80" rx="90" ry="70" fill="none" stroke="rgba(16, 185, 129, 0.4)" strokeWidth="2" strokeDasharray="3,3" />
            <ellipse cx="110" cy="80" rx="95" ry="75" fill="none" stroke="rgba(16, 185, 129, 0.2)" strokeWidth="1" />
            <ellipse cx="110" cy="80" rx="45" ry="35" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
            <rect x="104" y="65" width="12" height="30" fill="rgba(245, 158, 11, 0.2)" stroke="rgba(245, 158, 11, 0.4)" strokeWidth="1" />
            <circle cx="110" cy="98" r="3" fill="#ef4444" />
            <circle cx="110" cy="62" r="3" fill="#ef4444" />
            <circle cx="75" cy="50" r="3.5" fill="#a855f7" className="animate-pulse" />
            <circle cx="170" cy="80" r="3" fill="#06b6d4" />
            <circle cx="50" cy="110" r="3" fill="#06b6d4" />
            <circle cx="150" cy="130" r="3.5" fill="#a855f7" />
            <path d="M110 80 Q140 100 150 125" fill="none" stroke="#06b6d4" strokeWidth="2" strokeDasharray="4,2" />
            <text x="110" y="45" fill="rgba(255,255,255,0.6)" fontSize="7" textAnchor="middle">Offside Slip Setup</text>
          </svg>
          <div className="absolute top-2 right-2 bg-emerald-500/20 text-emerald-300 text-[10px] px-2 py-0.5 rounded font-mono">
            Interactive Board
          </div>
        </div>
      );
    }
    
    if (item.format === 'short_video') {
      return (
        <div 
          onClick={startVideoPlayback}
          className="w-full h-44 bg-black/60 rounded-xl relative flex items-center justify-center overflow-hidden border border-white/5 mb-3 group cursor-pointer"
        >
          <div className="absolute inset-0 bg-gradient-to-tr from-brand-purple/20 to-brand-cyan/20 opacity-40 group-hover:opacity-60 transition-opacity"></div>
          {isVideoPlaying ? (
            <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-col gap-1.5">
              <span className="text-[10px] text-brand-cyan font-mono animate-pulse">Streaming Reel...</span>
              <div className="w-full bg-white/10 rounded-full h-1">
                <div className="bg-brand-cyan h-full transition-all duration-300" style={{ width: `${videoProgress}%` }}></div>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20 group-hover:scale-110 transition-transform shadow-lg z-10">
              <Play className="w-6 h-6 text-white fill-white ml-0.5" />
            </div>
          )}
          {videoCompleted && (
            <div className="absolute top-2 right-2 bg-brand-cyan/20 text-brand-cyan text-[10px] px-2 py-0.5 rounded font-mono">
              Watched 100%
            </div>
          )}
          <span className="absolute bottom-2 right-2 bg-black/75 px-1.5 py-0.5 rounded text-[10px] text-gray-400 font-mono">0:24</span>
        </div>
      );
    }

    if (item.format === 'meme') {
      return (
        <div className="w-full h-40 bg-zinc-900 rounded-xl relative flex items-center justify-center overflow-hidden border border-white/5 mb-3">
          <div className="absolute inset-0 bg-gradient-to-br from-zinc-950/80 to-zinc-900/80"></div>
          <div className="text-center p-4 z-10">
            <p className="text-xl font-bold text-white tracking-wide font-sans mb-1 select-none">WHO DID THIS?</p>
            <p className="text-[10px] text-zinc-400 font-mono">[Click to view dressing room reaction compilation]</p>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full h-28 bg-gradient-to-r from-gray-900 to-indigo-950/40 rounded-xl relative overflow-hidden border border-white/5 mb-3">
        <div className="absolute inset-0 bg-grid-bg opacity-30"></div>
        <div className="absolute bottom-2 left-3 flex items-center gap-1">
          {item.entities.map((ent, idx) => (
            <span key={idx} className="text-[9px] bg-black/60 text-gray-300 px-1.5 py-0.5 rounded font-mono">
              #{ent.replace(/\s+/g, '')}
            </span>
          ))}
        </div>
      </div>
    );
  };

  const timingText = {
    'pre-match': 'Pre-match Analysis',
    'live': 'Live Match Feed',
    'innings_break': 'Innings Break',
    'post-match': 'Post-match Recap',
    'VAR_review': 'VAR Controversy',
    'toss': 'Toss Update',
    'celebrations': 'Post-match Celebration'
  }[item.timing] || item.timing;

  // Score inspector bar chart data
  const scoreComponents = [
    { label: 'DNA Match', value: breakdown.dna_match, positive: true },
    { label: 'Context', value: breakdown.context_match, positive: true },
    { label: 'Recency', value: breakdown.recency, positive: true },
    { label: 'Quality', value: breakdown.quality, positive: true },
    { label: 'Social Lift', value: breakdown.social_lift, positive: true },
    { label: 'Fatigue', value: breakdown.fatigue, positive: false },
    { label: 'Intensity', value: breakdown.intensity_penalty, positive: false },
  ].filter(c => c.value > 0);
  const maxVal = Math.max(...scoreComponents.map(c => c.value), 1);

  return (
    <article 
      onClick={handleCardClick}
      className="glass-panel glass-panel-interactive p-4 rounded-2xl flex flex-col text-left relative group select-none"
    >
      {/* Explainability Chip Row */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-semibold text-brand-cyan tracking-wider font-mono uppercase bg-brand-cyan/10 border border-brand-cyan/20 px-2 py-0.5 rounded-md">
          {timingText}
        </span>
        <span className="text-[10.5px] font-medium text-brand-purple flex items-center gap-1 font-sans">
          {explain_label}
        </span>
      </div>

      <h4 className="text-sm md:text-md font-bold text-white leading-snug mb-2 group-hover:text-brand-cyan transition-colors">
        {item.title}
      </h4>
      
      <p className="text-xs text-gray-400 leading-relaxed mb-4 truncate-3-lines">
        {item.description}
      </p>

      {renderMedia()}

      {item.format === 'poll' && (
        <div className="flex flex-col gap-2 mb-4 w-full" onClick={(e) => e.stopPropagation()}>
          {[
            "Yes, clear contact, absolute boundary penalty",
            "No, clean sweep, umpire got it wrong"
          ].map((option, idx) => {
            const isSelected = selectedPollOption === idx;
            const total = pollVotes[0] + pollVotes[1];
            const percent = Math.round((pollVotes[idx] / total) * 100);
            return (
              <button
                key={idx}
                disabled={selectedPollOption !== null}
                onClick={(e) => handlePollVote(idx, e)}
                className={`w-full text-left p-2.5 rounded-lg border text-xs font-medium flex justify-between items-center relative overflow-hidden transition-all ${
                  selectedPollOption === null 
                    ? 'bg-black/30 border-white/10 hover:border-brand-purple/40 hover:bg-brand-purple/5 text-gray-300' 
                    : isSelected 
                      ? 'border-brand-cyan/40 text-brand-cyan font-bold bg-brand-cyan/5' 
                      : 'border-white/5 text-gray-500 bg-white/1'
                }`}
              >
                {selectedPollOption !== null && (
                  <div className="absolute left-0 top-0 bottom-0 bg-brand-cyan/10 transition-all duration-500" style={{ width: `${percent}%` }}></div>
                )}
                <span className="z-10 truncate pr-4">{option}</span>
                {selectedPollOption !== null && (
                  <span className="z-10 font-mono text-[10px] text-brand-cyan font-bold">{percent}%</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Card Actions Panel */}
      <div className="flex items-center justify-between mt-auto border-t border-white/5 pt-3">
        <div className="flex items-center gap-1">
          {/* Like */}
          <button 
            onClick={handleLike}
            className={`p-1.5 rounded-lg hover:bg-white/5 transition-colors ${hasLiked ? 'text-red-500 bg-red-950/20' : 'text-gray-400 hover:text-red-500'}`}
          >
            <Heart className={`w-4 h-4 ${hasLiked ? 'fill-red-500' : ''}`} />
          </button>
          
          {/* Share */}
          <button 
            onClick={handleShare}
            className={`p-1.5 rounded-lg hover:bg-white/5 transition-colors ${hasShared ? 'text-brand-cyan bg-cyan-950/20' : 'text-gray-400 hover:text-brand-cyan'}`}
          >
            <Share2 className="w-4 h-4" />
          </button>
          
          {/* Hide */}
          <button 
            onClick={handleHide}
            title="Hide this item"
            className="p-1.5 rounded-lg hover:bg-white/5 text-gray-400 hover:text-gray-200 transition-colors"
          >
            <EyeOff className="w-4 h-4" />
          </button>

          {/* Quick Boost */}
          {dominantTrait !== 'general' && onBoostTrait && (
            <button
              onClick={handleBoost}
              title={boostedTrait ? `Boosted ${TRAIT_LABELS[dominantTrait]}!` : `Boost more ${TRAIT_LABELS[dominantTrait] || dominantTrait} content`}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold transition-all ml-1 ${
                boostedTrait
                  ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                  : 'bg-zinc-900 hover:bg-yellow-500/10 text-zinc-400 hover:text-yellow-300 border border-zinc-800 hover:border-yellow-500/30'
              }`}
            >
              <Zap className="w-3 h-3" />
              {boostedTrait ? `Boosted!` : `Boost ${TRAIT_LABELS[dominantTrait] || dominantTrait}`}
            </button>
          )}
        </div>

        {/* "Why am I seeing this?" Score Inspector */}
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setShowInspector(!showInspector)}
            title="Why am I seeing this?"
            className={`flex items-center gap-1 text-[10px] font-mono border px-2 py-0.5 rounded cursor-pointer transition-all select-none ${
              showInspector
                ? 'bg-brand-purple/20 border-brand-purple/40 text-brand-purple'
                : 'bg-black/30 border-white/5 text-gray-500 hover:border-brand-purple/30 hover:text-gray-300'
            }`}
          >
            <HelpCircle className="w-3 h-3 text-brand-cyan" />
            Why this? <span className="font-bold text-gray-300 ml-1">{score.toFixed(1)}</span>
          </button>

          {showInspector && (
            <div
              className="absolute bottom-full right-0 mb-2 w-64 p-4 bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl z-40 text-left"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-800">
                <div>
                  <p className="text-xs font-bold text-white">Why am I seeing this?</p>
                  <p className="text-[10px] text-zinc-400 font-mono mt-0.5">Ranking score: <span className="text-brand-cyan font-bold">{score.toFixed(2)}</span></p>
                </div>
                <button onClick={() => setShowInspector(false)} className="text-zinc-500 hover:text-zinc-300 text-xs p-1">✕</button>
              </div>

              {/* DNA trait weights of this content */}
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Content DNA Tags</p>
              <div className="flex flex-wrap gap-1 mb-3">
                {Object.entries(item.weights)
                  .filter(([, v]) => v > 0.2)
                  .sort(([, a], [, b]) => b - a)
                  .map(([trait, val]) => (
                    <span
                      key={trait}
                      className="text-[9px] px-2 py-0.5 rounded-full font-bold font-mono"
                      style={{ backgroundColor: `${TRAIT_COLORS[trait]}25`, color: TRAIT_COLORS[trait], border: `1px solid ${TRAIT_COLORS[trait]}40` }}
                    >
                      {TRAIT_LABELS[trait]} {Math.round(val * 100)}%
                    </span>
                  ))}
              </div>

              {/* Score component bars */}
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Score Breakdown</p>
              <div className="flex flex-col gap-1.5">
                {scoreComponents.map(({ label, value, positive }) => (
                  <div key={label} className="flex items-center gap-2">
                    <span className="text-[10px] text-zinc-400 w-20 shrink-0 font-mono">{label}</span>
                    <div className="flex-1 bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${(value / maxVal) * 100}%`,
                          backgroundColor: positive ? '#10b981' : '#f43f5e',
                        }}
                      />
                    </div>
                    <span className={`text-[10px] font-bold font-mono w-8 text-right ${positive ? 'text-emerald-400' : 'text-red-400'}`}>
                      {positive ? '+' : '-'}{value.toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-[9px] text-zinc-600 font-mono mt-3 leading-relaxed">
                {explain_label}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
