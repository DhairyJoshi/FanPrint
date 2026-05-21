import React, { useState, useEffect } from 'react';
import { User, Mail, Shield, Star, Swords, PlusCircle, X, TrendingUp } from 'lucide-react';
import { RadarChart } from './RadarChart';
import { DNAControlPanel } from './DNAControlPanel';

interface UserProfileData {
  username: string;
  display_name: string;
  email: string;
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
  favorite_teams: string[];
  rival_teams: string[];
}

interface ProfilePageProps {
  userProfile: UserProfileData;
  onUpdateDNA: (updatedProfile: UserProfileData) => void;
  token: string;
}

const API_BASE = 'http://localhost:8000/api';

const DNA_DIMS = ['tactics', 'players', 'controversy', 'comedy', 'fantasy', 'narrative'] as const;
const DIM_COLORS: Record<string, string> = {
  tactics: '#6366f1', players: '#0ea5e9', controversy: '#f43f5e',
  comedy: '#f59e0b', fantasy: '#10b981', narrative: '#a78bfa',
};

const SUGGESTED_TEAMS = ['RCB', 'CSK', 'MI', 'KKR', 'SRH', 'DC', 'GT', 'PBKS', 'LSG', 'RR', 'India', 'Australia', 'England', 'Pakistan'];

interface DNAHistoryPoint {
  timestamp: string;
  triggered_by: string;
  dna: Record<string, number>;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ userProfile, onUpdateDNA, token }) => {
  const [favInput, setFavInput] = useState('');
  const [rivalInput, setRivalInput] = useState('');
  const [dnaHistory, setDnaHistory] = useState<DNAHistoryPoint[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [selectedDim, setSelectedDim] = useState<string>('tactics');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch(`${API_BASE}/dna-history/${userProfile.username}/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setDnaHistory(data.history || []);
        }
      } catch (e) {
        console.error('Failed to load DNA history', e);
      } finally {
        setLoadingHistory(false);
      }
    };
    fetchHistory();
  }, [userProfile.username, token]);

  const addTeam = (type: 'favorite' | 'rival', team: string) => {
    if (!team.trim()) return;
    const clean = team.trim();
    if (type === 'favorite') {
      const existing = userProfile.favorite_teams || [];
      if (!existing.includes(clean)) {
        onUpdateDNA({ ...userProfile, favorite_teams: [...existing, clean] });
      }
      setFavInput('');
    } else {
      const existing = userProfile.rival_teams || [];
      if (!existing.includes(clean)) {
        onUpdateDNA({ ...userProfile, rival_teams: [...existing, clean] });
      }
      setRivalInput('');
    }
  };

  const removeTeam = (type: 'favorite' | 'rival', team: string) => {
    if (type === 'favorite') {
      onUpdateDNA({ ...userProfile, favorite_teams: (userProfile.favorite_teams || []).filter(t => t !== team) });
    } else {
      onUpdateDNA({ ...userProfile, rival_teams: (userProfile.rival_teams || []).filter(t => t !== team) });
    }
  };

  // Compute sparkline path from dna history
  const renderSparkline = () => {
    if (dnaHistory.length < 2) return null;
    const vals = dnaHistory.map(h => h.dna[selectedDim]);
    const min = Math.min(...vals, 0);
    const max = Math.max(...vals, 1);
    const range = max - min || 1;
    const W = 280, H = 64;
    const points = vals.map((v, i) => {
      const x = (i / (vals.length - 1)) * W;
      const y = H - ((v - min) / range) * H;
      return `${x},${y}`;
    });
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="w-full h-16 overflow-visible">
        <defs>
          <linearGradient id={`sg-${selectedDim}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={DIM_COLORS[selectedDim]} stopOpacity="0.3" />
            <stop offset="100%" stopColor={DIM_COLORS[selectedDim]} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polyline
          points={points.join(' ')}
          fill="none"
          stroke={DIM_COLORS[selectedDim]}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {vals.map((v, i) => (
          <circle
            key={i}
            cx={(i / (vals.length - 1)) * W}
            cy={H - ((v - min) / range) * H}
            r="2.5"
            fill={DIM_COLORS[selectedDim]}
            opacity="0.8"
          />
        ))}
        <text x={W - 2} y={H - ((vals[vals.length - 1] - min) / range) * H - 6} fill={DIM_COLORS[selectedDim]} fontSize="9" textAnchor="end" className="font-mono">
          {(vals[vals.length - 1] * 100).toFixed(0)}%
        </text>
      </svg>
    );
  };

  return (
    <div className="flex flex-col gap-6 w-full text-left py-2">
      <div>
        <h2 className="text-xl font-bold text-white tracking-wide">FAN PROFILE</h2>
        <p className="text-xs text-gray-400 font-mono tracking-wider uppercase mt-1">
          Manage your identity graph and personalization settings
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Identity card */}
          <div className="glass-panel p-6 rounded-2xl border border-dark-border flex flex-col gap-5 relative overflow-hidden">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                <User className="w-7 h-7 text-brand-purple" />
              </div>
              <div className="flex flex-col min-w-0">
                <h3 className="text-md font-bold text-white truncate leading-snug">{userProfile.display_name}</h3>
                <span className="text-xs text-gray-400 font-mono">@{userProfile.username}</span>
              </div>
            </div>
            <div className="border-t border-dark-border/80 pt-4 flex flex-col gap-3.5">
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-zinc-500 shrink-0" />
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider font-mono">Email Address</span>
                  <span className="text-xs text-gray-300 truncate">{userProfile.email || 'Not provided'}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Shield className="w-4 h-4 text-zinc-500 shrink-0" />
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider font-mono">Account Type</span>
                  <span className="text-xs text-brand-cyan font-semibold">Standard FanPrint Member</span>
                </div>
              </div>
            </div>
          </div>

          <RadarChart dna={userProfile.dna} />

          {/* Team Affinity Card */}
          <div className="glass-panel p-5 rounded-2xl border border-dark-border flex flex-col gap-4">
            <div>
              <h3 className="text-xs font-bold text-white tracking-wide uppercase">Team Affinity</h3>
              <p className="text-[10px] text-gray-400 font-mono mt-0.5">Content from your teams gets +1.0 ranking boost</p>
            </div>

            {/* Favorite Teams */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-yellow-400" />
                <span className="text-[10px] font-bold text-gray-300 uppercase tracking-wider">Favourite Teams</span>
              </div>
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {(userProfile.favorite_teams || []).map(team => (
                  <span key={team} className="flex items-center gap-1 bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 text-[10px] px-2 py-0.5 rounded-full font-semibold">
                    {team}
                    <button onClick={() => removeTeam('favorite', team)} className="hover:text-yellow-100 ml-0.5 cursor-pointer"><X className="w-2.5 h-2.5" /></button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  value={favInput}
                  onChange={e => setFavInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addTeam('favorite', favInput)}
                  placeholder="Add team..."
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-zinc-600 focus:outline-none focus:border-yellow-500/40"
                />
                <button onClick={() => addTeam('favorite', favInput)} className="p-1.5 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 rounded-lg hover:bg-yellow-500/20 cursor-pointer">
                  <PlusCircle className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {SUGGESTED_TEAMS.filter(t => !(userProfile.favorite_teams || []).includes(t)).slice(0, 6).map(t => (
                  <button key={t} onClick={() => addTeam('favorite', t)} className="text-[9px] text-zinc-500 hover:text-yellow-300 hover:bg-yellow-500/10 border border-zinc-800 hover:border-yellow-500/30 px-1.5 py-0.5 rounded-full transition-all cursor-pointer">
                    + {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Rival Teams */}
            <div className="flex flex-col gap-2 border-t border-zinc-800 pt-3">
              <div className="flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 text-red-400" />
                <span className="text-[10px] font-bold text-gray-300 uppercase tracking-wider">Rival Teams</span>
              </div>
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {(userProfile.rival_teams || []).map(team => (
                  <span key={team} className="flex items-center gap-1 bg-red-500/10 border border-red-500/30 text-red-300 text-[10px] px-2 py-0.5 rounded-full font-semibold">
                    {team}
                    <button onClick={() => removeTeam('rival', team)} className="hover:text-red-100 ml-0.5 cursor-pointer"><X className="w-2.5 h-2.5" /></button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  value={rivalInput}
                  onChange={e => setRivalInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addTeam('rival', rivalInput)}
                  placeholder="Add rival team..."
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-zinc-600 focus:outline-none focus:border-red-500/40"
                />
                <button onClick={() => addTeam('rival', rivalInput)} className="p-1.5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/20 cursor-pointer">
                  <PlusCircle className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* DNA History Chart */}
          <div className="glass-panel p-5 rounded-2xl border border-dark-border">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand-purple" />
                <div>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wide">DNA Trait History</h3>
                  <p className="text-[10px] text-gray-400 font-mono">How your interests have evolved from interactions</p>
                </div>
              </div>
            </div>

            {/* Dimension selector */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {DNA_DIMS.map(dim => (
                <button
                  key={dim}
                  onClick={() => setSelectedDim(dim)}
                  className={`text-[10px] px-2.5 py-1 rounded-lg font-bold transition-all border cursor-pointer ${
                    selectedDim === dim
                      ? 'text-white border-opacity-60'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                  }`}
                  style={selectedDim === dim ? { backgroundColor: `${DIM_COLORS[dim]}25`, borderColor: `${DIM_COLORS[dim]}60`, color: DIM_COLORS[dim] } : {}}
                >
                  {dim.charAt(0).toUpperCase() + dim.slice(1)}
                </button>
              ))}
            </div>

            {loadingHistory ? (
              <div className="h-16 animate-shimmer rounded-lg"></div>
            ) : dnaHistory.length < 2 ? (
              <div className="h-16 flex items-center justify-center">
                <p className="text-[11px] text-zinc-500 font-mono">Interact with feed cards to build history</p>
              </div>
            ) : (
              <div className="w-full">
                {renderSparkline()}
                <div className="flex justify-between mt-1">
                  <span className="text-[9px] text-zinc-600 font-mono">Oldest</span>
                  <span className="text-[9px] text-zinc-600 font-mono">{dnaHistory.length} data points</span>
                  <span className="text-[9px] text-zinc-600 font-mono">Latest</span>
                </div>
              </div>
            )}

            {/* Current values mini bar */}
            <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-zinc-800">
              {DNA_DIMS.map(dim => (
                <div key={dim} className="flex flex-col gap-1">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">{dim}</span>
                    <span className="text-[9px] font-mono" style={{ color: DIM_COLORS[dim] }}>
                      {Math.round((userProfile.dna[dim] || 0) * 100)}%
                    </span>
                  </div>
                  <div className="h-1 bg-zinc-900 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${(userProfile.dna[dim] || 0) * 100}%`, backgroundColor: DIM_COLORS[dim] }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* DNA Control Panel */}
          <DNAControlPanel userProfile={userProfile} onUpdateDNA={onUpdateDNA} />
        </div>
      </div>
    </div>
  );
};
