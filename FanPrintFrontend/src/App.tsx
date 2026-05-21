import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { OnboardingQuiz } from './components/OnboardingQuiz';
import { FeedCard } from './components/FeedCard';
import { AuthPage } from './components/AuthPage';
import { ProfilePage } from './components/ProfilePage';
import { Sparkles, RefreshCw, Compass, AlertCircle } from 'lucide-react';

const API_BASE = 'http://localhost:8000/api';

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

export default function App() {
  const [currentUser, setCurrentUser] = useState<string>(() => {
    const saved = localStorage.getItem('fanprint_user');
    if (saved) {
      try {
        const u = JSON.parse(saved);
        return u.username || '';
      } catch (e) {
        return '';
      }
    }
    return '';
  });

  const [userProfile, setUserProfile] = useState<UserProfileData | null>(() => {
    const saved = localStorage.getItem('fanprint_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return !!localStorage.getItem('fanprint_user');
  });

  const [activeTab, setActiveTab] = useState<'feed' | 'profile'>('feed');
  const [token, setToken] = useState<string>(() => {
    return localStorage.getItem('fanprint_token') || '';
  });

  const [activeContext, setActiveContext] = useState<any>(null);
  const [aiSummary, setAiSummary] = useState<string>('');
  const [feedItems, setFeedItems] = useState<any[]>([]);
  const [feedMode, setFeedMode] = useState<'ranked' | 'exploratory' | 'onboarding'>('ranked');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const handleLogout = () => {
    localStorage.removeItem('fanprint_user');
    localStorage.removeItem('fanprint_token');
    setCurrentUser('');
    setUserProfile(null);
    setToken('');
    setIsAuthenticated(false);
    setFeedItems([]);
    setActiveTab('feed');
    setFeedMode('ranked');
    addLog('User logged out. Session cleared.', 'success');
  };

  const handleAuthSuccess = (user: any, tokenVal: string, isNewUser: boolean) => {
    localStorage.setItem('fanprint_user', JSON.stringify(user));
    localStorage.setItem('fanprint_token', tokenVal);
    setCurrentUser(user.username);
    setUserProfile(user);
    setToken(tokenVal);
    setIsAuthenticated(true);
    addLog(`Authenticated as ${user.display_name}`, 'success');

    if (isNewUser) {
      setFeedMode('onboarding');
    } else {
      setFeedMode('ranked');
      loadData(user.username, false, tokenVal);
    }
  };

  const addLog = (text: string, type: 'api' | 'dna' | 'context' | 'success' = 'api') => {
    console.log(`[${type.toUpperCase()}] ${text}`);
  };

  const loadData = async (username: string, skipLog = false, overrideToken?: string) => {
    if (!username) return;
    try {
      setLoading(true);
      setError('');
      if (!skipLog) {
        addLog(`GET /api/feed/${username}/ - Fetching ranked feed...`, 'api');
      }

      const currentToken = overrideToken || localStorage.getItem('fanprint_token') || '';
      const res = await fetch(`${API_BASE}/feed/${username}/`, {
        headers: {
          'Authorization': `Bearer ${currentToken}`
        }
      });
      if (!res.ok) throw new Error('Failed to connect to backend server. Make sure it is running at localhost:8000');

      const data = await res.json();
      setUserProfile(data.user);
      localStorage.setItem('fanprint_user', JSON.stringify(data.user));
      setActiveContext(data.active_context);
      setAiSummary(data.ai_summary);
      setFeedItems(data.feed);

      if (!skipLog) {
        addLog(`Success: Loaded profile for ${data.user.display_name}. Fetched ${data.feed.length} scored cards.`, 'success');
        addLog(`Active context phase: "${data.active_context.phase}"`, 'context');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Server error connecting to backend.');
      addLog(`Error loading data: ${err.message}`, 'api');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      loadData(currentUser);
    }
  }, [currentUser]);

  // Quick-Boost: add dominant trait of a card to user's boosted_traits
  const handleBoostTrait = async (trait: string) => {
    if (!userProfile) return;
    const currentBoosted = userProfile.boosted_traits || [];
    if (currentBoosted.includes(trait)) return;
    const newBoosted = [...currentBoosted, trait];
    const updatedProfile = { ...userProfile, boosted_traits: newBoosted };
    await handleUpdateDNA(updatedProfile);
    addLog(`⚡ Quick-Boost applied: trait "${trait}" added to boosted list`, 'dna');
  };

  // Toggle mute a trait from the header dropdown
  const handleToggleMute = async (trait: string) => {
    if (!userProfile) return;
    const current = userProfile.muted_traits || [];
    const newMuted = current.includes(trait)
      ? current.filter((t) => t !== trait)
      : [...current, trait];
    const updatedProfile = { ...userProfile, muted_traits: newMuted };
    await handleUpdateDNA(updatedProfile);
    addLog(`🔇 Mute toggled: "${trait}" → ${newMuted.includes(trait) ? 'muted' : 'unmuted'}`, 'dna');
  };

  const handleEvent = async (contentId: number, eventType: string, duration = 0.0) => {
    if (!userProfile) return;

    addLog(`POST /api/events/ - User triggered "${eventType}" on item #${contentId}`, 'api');

    try {
      const currentToken = localStorage.getItem('fanprint_token') || '';
      const res = await fetch(`${API_BASE}/events/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentToken}`
        },
        body: JSON.stringify({
          username: userProfile.username,
          content_id: contentId,
          event_type: eventType,
          duration: duration
        })
      });

      if (res.ok) {
        const data = await res.json();
        setUserProfile(data.updated_user);
        localStorage.setItem('fanprint_user', JSON.stringify(data.updated_user));

        // Render updated DNA to log
        const d = data.updated_user.dna;
        addLog(
          `DNA Updated -> T: ${d.tactics.toFixed(2)}, P: ${d.players.toFixed(2)}, C: ${d.controversy.toFixed(2)}, Co: ${d.comedy.toFixed(2)}, F: ${d.fantasy.toFixed(2)}, N: ${d.narrative.toFixed(2)}`,
          'dna'
        );

        // Auto reload feed if event was hidden or strong reaction to show instant divergence
        if (['hide', 'react', 'completion'].includes(eventType)) {
          addLog(`Re-ranking feed due to high-priority signal: "${eventType}"`, 'api');
          loadData(currentUser, true);
        }
      }
    } catch (err) {
      console.error('Error sending event:', err);
    }
  };

  // Manual sliders update
  const handleUpdateDNA = async (updatedProfile: UserProfileData) => {
    setUserProfile(updatedProfile);
    localStorage.setItem('fanprint_user', JSON.stringify(updatedProfile));
    addLog(`POST /api/tune/ - Saving manual DNA adjustments...`, 'api');

    try {
      const currentToken = localStorage.getItem('fanprint_token') || '';
      const res = await fetch(`${API_BASE}/tune/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentToken}`
        },
        body: JSON.stringify({
          username: updatedProfile.username,
          dna: updatedProfile.dna,
          secondary: updatedProfile.secondary,
          muted_traits: updatedProfile.muted_traits,
          boosted_traits: updatedProfile.boosted_traits,
          favorite_teams: updatedProfile.favorite_teams || [],
          rival_teams: updatedProfile.rival_teams || [],
        })
      });

      if (res.ok) {
        const data = await res.json();
        setUserProfile(data.user);
        localStorage.setItem('fanprint_user', JSON.stringify(data.user));
        addLog(`DNA Saved successfully. Manual override applied.`, 'success');
        // Reload feed to show changes instantly
        loadData(currentUser, true);
      }
    } catch (err) {
      console.error('Error tuning preferences:', err);
    }
  };

  const handleOnboardingComplete = async (onboardingDna: any) => {
    if (!userProfile) return;

    addLog(`POST /api/tune/ - Submitting quiz answers...`, 'api');

    try {
      const currentToken = localStorage.getItem('fanprint_token') || '';
      const res = await fetch(`${API_BASE}/tune/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentToken}`
        },
        body: JSON.stringify({
          username: userProfile.username,
          dna: {
            tactics: onboardingDna.tactics,
            players: onboardingDna.players,
            controversy: onboardingDna.controversy,
            comedy: onboardingDna.comedy,
            fantasy: onboardingDna.fantasy,
            narrative: onboardingDna.narrative
          },
          secondary: {
            intensity: onboardingDna.intensity,
            freshness_tolerance: onboardingDna.freshness_tolerance
          },
          muted_traits: [],
          boosted_traits: []
        })
      });

      if (res.ok) {
        const data = await res.json();
        setUserProfile(data.user);
        localStorage.setItem('fanprint_user', JSON.stringify(data.user));
        addLog(`Quiz complete. Initial profile weights set!`, 'success');
        setFeedMode('ranked');
        loadData(currentUser);
      }
    } catch (err) {
      console.error('Error submitting onboarding:', err);
    }
  };


  // Separating exploratory card vs normal card
  // Keep 20-30% exploratory (e.g. if exploratory mode, shuffle items. In normal mode, highlight items with lower rankings as exploratory).
  const renderFeedContent = () => {
    if (loading) {
      return (
        <div className="flex flex-col gap-4 py-8">
          {[1, 2, 3].map((n) => (
            <div key={n} className="glass-panel p-6 rounded-2xl border border-dark-border h-48 animate-shimmer"></div>
          ))}
        </div>
      );
    }

    if (feedItems.length === 0) {
      return (
        <div className="text-center py-16 glass-panel rounded-2xl border border-dark-border">
          <AlertCircle className="w-12 h-12 text-brand-purple mx-auto mb-4 animate-bounce" />
          <h3 className="text-lg font-bold text-gray-200 mb-2">No Feed Items Found</h3>
          <p className="text-sm text-gray-400 max-w-sm mx-auto">
            Click 'Reset Demo' in the sidebar console to seed the content library and initialize user profiles.
          </p>
        </div>
      );
    }

    if (feedMode === 'exploratory') {
      // Shuffled feed: show items with complete random order
      const exploratoryItems = [...feedItems]
        .map(item => ({ ...item, isExploratory: true }))
        .sort(() => Math.random() - 0.5);

      return (
        <div className="flex flex-col gap-4 py-4">
          <div className="bg-zinc-900 border border-brand-cyan/20 rounded-xl p-4 text-xs text-brand-cyan mb-2 leading-relaxed">
            <strong>Exploratory Mode Active:</strong> We've shuffled the feed and bypassed your preferences to introduce you to new teams, formats, and opinions. This prevents the overfitting filter-bubble effect!
          </div>
          {exploratoryItems.map((card, idx) => (
            <FeedCard
              key={`expl-${card.item.id}-${idx}`}
              cardData={{
                ...card,
                explain_label: "Outside your usual feed bubble"
              }}
              onEvent={handleEvent}
              onBoostTrait={handleBoostTrait}
            />
          ))}
        </div>
      );
    }

    // Normal mode: Standard ranked feed.
    const feedWithExploratory = [...feedItems];
    if (feedWithExploratory.length >= 4) {
      const lowestScoredCard = feedWithExploratory[feedWithExploratory.length - 1];
      feedWithExploratory.pop();
      feedWithExploratory.splice(3, 0, {
        ...lowestScoredCard,
        explain_label: "Exploratory: Outside your usual bubble"
      });
    }

    return (
      <div className="flex flex-col gap-4 py-4">
        {feedWithExploratory.map((card, idx) => (
          <FeedCard
            key={`${card.item.id}-${idx}`}
            cardData={card}
            onEvent={handleEvent}
            onBoostTrait={handleBoostTrait}
          />
        ))}
      </div>
    );
  };

  if (!isAuthenticated) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-dark-bg text-gray-100 flex flex-col items-center pb-12 grid-bg">
      <div className="w-full max-w-7xl px-4 flex flex-col gap-6">

        <Header
          displayName={userProfile?.display_name || currentUser}
          onLogout={handleLogout}
          activeContext={activeContext}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          mutedTraits={userProfile?.muted_traits || []}
          onToggleMute={handleToggleMute}
        />

        {error && (
          <div className="bg-red-950/30 border border-red-500/30 rounded-2xl p-4 text-sm text-red-400 text-left flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
            <button
              onClick={() => loadData(currentUser)}
              className="ml-auto flex items-center gap-1 bg-red-500/20 text-red-300 px-3 py-1 rounded-lg text-xs font-bold hover:bg-red-500/30"
            >
              <RefreshCw className="w-3 h-3" /> Retry Connection
            </button>
          </div>
        )}

        <div className="flex justify-center w-full">
          <div className="w-full max-w-3xl flex flex-col gap-4">

            {activeTab === 'feed' ? (
              /* Feed Content Area */
              <div className="flex flex-col gap-4">

                {/* Feed Mode Switcher */}
                <div className="flex justify-between items-center bg-zinc-950 border border-zinc-800 p-1 rounded-xl">
                  <button
                    onClick={() => setFeedMode('ranked')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${feedMode === 'ranked' ? 'bg-zinc-800 text-white border border-zinc-700' : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Personalized Feed
                  </button>
                  <button
                    onClick={() => setFeedMode('exploratory')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${feedMode === 'exploratory' ? 'bg-zinc-800 text-white border border-zinc-700' : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    Exploratory (Bubble Breaker)
                  </button>
                </div>

                {/* AI Personalized Overview Bar */}
                {userProfile && feedMode === 'ranked' && (
                  <div className="glass-panel p-4 rounded-2xl border border-zinc-800 text-left relative overflow-hidden flex flex-col gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-brand-purple" />
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">AI Feed Curator</span>
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed font-sans">
                      {aiSummary || "Curating your perfect sports match experience..."}
                    </p>
                  </div>
                )}

                {/* Render Feed Cards, Onboarding, or Loader */}
                {feedMode === 'onboarding' ? (
                  <OnboardingQuiz onComplete={handleOnboardingComplete} />
                ) : (
                  renderFeedContent()
                )}

              </div>
            ) : (
              /* Profile Content Area */
              <div className="w-full">
                {userProfile && (
                  <ProfilePage
                    userProfile={userProfile}
                    onUpdateDNA={handleUpdateDNA}
                    token={token}
                  />
                )}
              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
