import { useState, useEffect } from 'react';
import { 
  Database, Users, Activity, Layers, Plus, Edit, Trash2, 
  RefreshCw, LogOut, Radio, Check, X, Shield, PlusCircle,
  Play, Terminal, Zap, BarChart2
} from 'lucide-react';

interface ContentItem {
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
  secondary: {
    intensity: number;
    freshness: number;
  };
  entities: string[];
  timing: string;
  created_at: string;
  quality_score: number;
  social_lift: number;
}

interface UserProfile {
  username: string;
  display_name: string;
  email: string;
  is_admin: boolean;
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
}

interface DashboardProps {
  user: any;
  token: string;
  onLogout: () => void;
}

const API_BASE = 'http://localhost:8000/api';

export function Dashboard({ user, token, onLogout }: DashboardProps) {
  // Stats state
  const [stats, setStats] = useState({
    content_count: 0,
    user_count: 0,
    event_count: 0,
    active_context: {
      match_name: 'None',
      status: 'none',
      phase: 'none',
      event_description: ''
    }
  });

  // Content state
  const [contentList, setContentList] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Live match state editor
  const [matchName, setMatchName] = useState('CSK vs RCB, IPL Match');
  const [matchStatus, setMatchStatus] = useState('live');
  const [matchPhase, setMatchPhase] = useState('toss');
  const [matchDesc, setMatchDesc] = useState('');

  // Modal editor state
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  
  // Form fields
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formFormat, setFormFormat] = useState('article');
  const [formMediaUrl, setFormMediaUrl] = useState('');
  const [formMediaType, setFormMediaType] = useState('image');
  const [formTiming, setFormTiming] = useState('live');
  const [formQuality, setFormQuality] = useState(0.5);
  const [formSocialLift, setFormSocialLift] = useState(0.0);
  const [formShelfLife, setFormShelfLife] = useState(60);
  const [formEntities, setFormEntities] = useState('');
  
  // Weights fields
  const [wTactics, setWTactics] = useState(0.5);
  const [wPlayers, setWPlayers] = useState(0.5);
  const [wControversy, setWControversy] = useState(0.5);
  const [wComedy, setWComedy] = useState(0.5);
  const [wFantasy, setWFantasy] = useState(0.5);
  const [wNarrative, setWNarrative] = useState(0.5);
  
  // Secondary weights fields
  const [wIntensity, setWIntensity] = useState(0.5);
  const [wFreshness, setWFreshness] = useState(0.5);

  // Relocated console & User management states
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'content' | 'users' | 'simulator' | 'heatmap'>('content');
  const [logs, setLogs] = useState<{ id: string; time: string; message: string; type: 'info' | 'success' | 'warn' | 'error' }[]>([]);

  // Custom Seed states
  const [customSeedFile, setCustomSeedFile] = useState<File | null>(null);
  const [customSeedItems, setCustomSeedItems] = useState<any[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  // Feed Simulator state
  const [simWeights, setSimWeights] = useState({ tactics: 0.5, players: 0.5, controversy: 0.5, comedy: 0.5, fantasy: 0.5, narrative: 0.5 });
  const [simTiming, setSimTiming] = useState('live');
  const [simQuality, setSimQuality] = useState(0.7);
  const [simTitle, setSimTitle] = useState('Simulated Content Item');
  const [simResults, setSimResults] = useState<any>(null);
  const [simLoading, setSimLoading] = useState(false);

  // Platform Heatmap state
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setCustomSeedFile(file);
    setCustomSeedItems(null);
    setParseError(null);

    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        if (!Array.isArray(parsed)) {
          throw new Error('Seed file must contain a JSON array of content items.');
        }
        if (parsed.length === 0) {
          throw new Error('Seed file contains an empty array.');
        }
        parsed.forEach((item: any, idx: number) => {
          if (!item.title || !item.description) {
            throw new Error(`Item at index ${idx} is missing required 'title' or 'description' field.`);
          }
        });
        setCustomSeedItems(parsed);
        addLog(`Successfully parsed custom seed file: ${parsed.length} items ready.`, 'success');
      } catch (err: any) {
        setParseError(err.message || 'Failed to parse JSON file.');
        addLog(`Seed file error: ${err.message}`, 'error');
        setCustomSeedFile(null);
        setCustomSeedItems(null);
      }
    };
    reader.readAsText(file);
  };

  const downloadTemplate = () => {
    const templateData = [
      {
        title: "Bowling Length Analysis: How Bumrah Silenced Dhoni in the Death Overs",
        description: "An in-depth visual breakdown showing how Jasprit Bumrah utilized wide Yorkers and off-cutter slower balls to completely dry up Dhoni's scoring zones in the final 3 overs.",
        format: "stat_card",
        media_url: "tactics_death_bowling",
        media_type: "tactics_board",
        weights: {
          tactics: 0.95,
          players: 0.6,
          controversy: 0.1,
          comedy: 0.0,
          fantasy: 0.4,
          narrative: 0.5
        },
        secondary: {
          intensity: 0.9,
          freshness: 0.3
        },
        entities: ["Jasprit Bumrah", "MS Dhoni", "MI", "CSK"],
        timing: "post-match",
        quality_score: 0.85,
        social_lift: 0.45,
        shelf_life_minutes: 60
      }
    ];

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(templateData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "content_seed_template.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    addLog('Downloaded JSON content seed template.', 'info');
  };

  const addLog = (message: string, type: 'info' | 'success' | 'warn' | 'error' = 'info') => {
    const time = new Date().toLocaleTimeString();
    const id = Math.random().toString(36).substring(2, 11);
    setLogs(prev => [{ id, time, message, type }, ...prev].slice(0, 100));
  };

  useEffect(() => {
    addLog('FanPrint Admin Panel initialized.', 'info');
    addLog('Secure connection established with backend API.', 'success');
  }, []);

  const loadUsersData = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/users/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to load user profiles.');
      const data = await res.json();
      setUsersList(data.users || []);
      addLog(`Synchronized ${data.users?.length || 0} user profiles.`, 'success');
      
      // Auto-select first user if none is selected
      if (data.users && data.users.length > 0 && !selectedUser) {
        const defaultUser = data.users.find((u: any) => u.username !== 'admin') || data.users[0];
        setSelectedUser(defaultUser.username);
      }
    } catch (err: any) {
      console.error(err);
      addLog(`Failed to fetch user profiles: ${err.message}`, 'error');
    }
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      addLog('Syncing dashboard state...', 'info');
      
      // Load Stats
      const statsRes = await fetch(`${API_BASE}/admin/status/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!statsRes.ok) throw new Error('Failed to load system metrics.');
      const statsData = await statsRes.json();
      setStats(statsData.stats);
      addLog('System metrics loaded successfully.', 'success');

      // Pre-fill live controller
      if (statsData.stats.active_context) {
        setMatchName(statsData.stats.active_context.match_name || 'CSK vs RCB, IPL Match');
        setMatchStatus(statsData.stats.active_context.status || 'live');
        setMatchPhase(statsData.stats.active_context.phase || 'toss');
        setMatchDesc(statsData.stats.active_context.event_description || '');
      }

      // Load Content
      const contentRes = await fetch(`${API_BASE}/admin/content/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!contentRes.ok) throw new Error('Failed to fetch content items.');
      const contentData = await contentRes.json();
      setContentList(contentData.items);
      addLog(`Synchronized ${contentData.items?.length || 0} content library items.`, 'success');
      
      // Load Users
      await loadUsersData();
      
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error communicating with administration backend.');
      addLog(`Sync failed: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [token]);

  const showNotification = (msg: string, type: 'success' | 'error') => {
    if (type === 'success') {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 4000);
    } else {
      setError(msg);
      setTimeout(() => setError(''), 5000);
    }
  };

  // Reset database seeding
  const handleSystemReset = async () => {
    const seedMsg = customSeedItems 
      ? `re-seed with ${customSeedItems.length} custom content items` 
      : 're-seed default profiles & content items';
    if (!window.confirm(`Are you sure you want to purge all events and ${seedMsg}?`)) return;
    try {
      setLoading(true);
      addLog('Initiating database reset & re-seeding...', 'warn');
      const res = await fetch(`${API_BASE}/demo/`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          action: 'reset',
          content_items: customSeedItems || undefined
        })
      });
      if (!res.ok) throw new Error('Seed reset failed.');
      const data = await res.json();
      showNotification('Database successfully reset and populated with seed items.', 'success');
      addLog(`Database successfully reset and populated with ${customSeedItems ? customSeedItems.length : 12} content items.`, 'success');
      setCustomSeedFile(null);
      setCustomSeedItems(null);
      
      setStats(prev => ({ ...prev, active_context: data.active_context }));
      loadDashboardData();
    } catch (err: any) {
      showNotification(err.message || 'Error resetting seed.', 'error');
      addLog(`Reset failed: ${err.message}`, 'error');
      setLoading(false);
    }
  };

  // Submit match context
  const handleUpdateMatchContext = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      addLog(`Broadcasting match context update for phase: ${matchPhase}...`, 'info');
      const res = await fetch(`${API_BASE}/admin/match-context/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          match_name: matchName,
          status: matchStatus,
          phase: matchPhase,
          event_description: matchDesc
        })
      });
      if (!res.ok) throw new Error('Failed to update live match context.');
      const data = await res.json();
      setStats(prev => ({ ...prev, active_context: data.active_context }));
      showNotification(`Match context updated to phase: "${matchPhase}"`, 'success');
      addLog(`Broadcast success. Phase: "${matchPhase}", Status: "${matchStatus}"`, 'success');
    } catch (err: any) {
      showNotification(err.message || 'Error updating match context.', 'error');
      addLog(`Broadcast failed: ${err.message}`, 'error');
    }
  };

  // Trigger targeted persona behavior simulation
  const handleSimulateBehavior = async (targetUsername: string, scenario: 'stat_nerd_clicks' | 'meme_fan_clicks') => {
    try {
      addLog(`Triggering behavioral simulation: "${scenario}" for user: @${targetUsername}...`, 'info');
      const res = await fetch(`${API_BASE}/demo/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'simulate_behavior',
          username: targetUsername,
          scenario: scenario
        })
      });
      if (!res.ok) throw new Error('Simulation failed.');
      const data = await res.json();
      showNotification(`Simulation complete for @${targetUsername}!`, 'success');
      addLog(`Simulation complete! Triggered ${data.events_triggered} events for user: @${targetUsername}`, 'success');
      
      // Reload user data so we show updated DNA weights instantly
      await loadUsersData();
    } catch (err: any) {
      showNotification(err.message || 'Error running simulation.', 'error');
      addLog(`Simulation failed: ${err.message}`, 'error');
    }
  };

  // Delete Content Item
  const handleDeleteContent = async (id: number) => {
    if (!window.confirm(`Delete content item #${id}?`)) return;
    try {
      const res = await fetch(`${API_BASE}/admin/content/${id}/delete/`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Delete request failed.');
      setContentList(prev => prev.filter(item => item.id !== id));
      setStats(prev => ({ ...prev, content_count: prev.content_count - 1 }));
      showNotification('Content item deleted successfully.', 'success');
    } catch (err: any) {
      showNotification(err.message || 'Error deleting item.', 'error');
    }
  };

  // Open modal for Create
  const handleOpenCreateModal = () => {
    setEditingItem(null);
    setFormTitle('');
    setFormDesc('');
    setFormFormat('article');
    setFormMediaUrl('tactics_death_bowling');
    setFormMediaType('image');
    setFormTiming('live');
    setFormQuality(0.8);
    setFormSocialLift(0.2);
    setFormShelfLife(60);
    setFormEntities('IPL, Cricket');
    setWTactics(0.5);
    setWPlayers(0.5);
    setWControversy(0.5);
    setWComedy(0.5);
    setWFantasy(0.5);
    setWNarrative(0.5);
    setWIntensity(0.5);
    setWFreshness(0.5);
    setShowModal(true);
  };

  // Open modal for Edit
  const handleOpenEditModal = (item: ContentItem) => {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormDesc(item.description);
    setFormFormat(item.format);
    setFormMediaUrl(item.media_url || '');
    setFormMediaType(item.media_type || 'image');
    setFormTiming(item.timing || 'live');
    setFormQuality(item.quality_score);
    setFormSocialLift(item.social_lift);
    // Parse entities array back to string
    setFormEntities(item.entities ? item.entities.join(', ') : '');
    
    setWTactics(item.weights.tactics);
    setWPlayers(item.weights.players);
    setWControversy(item.weights.controversy);
    setWComedy(item.weights.comedy);
    setWFantasy(item.weights.fantasy);
    setWNarrative(item.weights.narrative);
    setWIntensity(item.secondary.intensity);
    setWFreshness(item.secondary.freshness);
    
    setShowModal(true);
  };

  // Submit Create or Edit Form
  const handleSaveContentItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formDesc) {
      alert('Title and Description are required.');
      return;
    }

    const payload = {
      title: formTitle,
      description: formDesc,
      format: formFormat,
      media_url: formMediaUrl,
      media_type: formMediaType,
      timing: formTiming,
      quality_score: Number(formQuality),
      social_lift: Number(formSocialLift),
      shelf_life_minutes: Number(formShelfLife),
      entities: formEntities,
      weights: {
        tactics: Number(wTactics),
        players: Number(wPlayers),
        controversy: Number(wControversy),
        comedy: Number(wComedy),
        fantasy: Number(wFantasy),
        narrative: Number(wNarrative)
      },
      secondary: {
        intensity: Number(wIntensity),
        freshness: Number(wFreshness)
      }
    };

    try {
      let res;
      if (editingItem) {
        // Edit Mode
        res = await fetch(`${API_BASE}/admin/content/${editingItem.id}/`, {
          method: 'POST', // Backend accepts POST/PUT
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      } else {
        // Create Mode
        res = await fetch(`${API_BASE}/admin/content/create/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      }

      if (!res.ok) throw new Error('Request failed to save content item.');
      
      showNotification(
        editingItem ? 'Content item updated successfully!' : 'Content item created successfully!', 
        'success'
      );
      
      setShowModal(false);
      loadDashboardData();
    } catch (err: any) {
      alert(err.message || 'Error saving content item.');
    }
  };

  // Auto-tag all content using Gemini API
  const handleAutoTagContent = async () => {
    if (!window.confirm('Auto-tag all content items using Gemini AI? This will analyze and update DNA weights.')) return;
    try {
      setLoading(true);
      addLog('Starting auto-tag operation using Gemini API...', 'info');
      const res = await fetch(`${API_BASE}/admin/auto-tag-content/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ action: 'tag_all' })
      });
      if (!res.ok) throw new Error('Auto-tag request failed.');
      const data = await res.json();
      addLog(`Successfully auto-tagged ${data.tagged_count} content items.`, 'success');
      if (data.failed_count > 0) {
        addLog(`Warning: ${data.failed_count} items failed to tag.`, 'warn');
      }
      showNotification(`Auto-tagged ${data.tagged_count} items successfully!`, 'success');
      loadDashboardData();
    } catch (err: any) {
      showNotification(err.message || 'Error auto-tagging content.', 'error');
      addLog(`Auto-tag failed: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Generate personalized descriptions for all content
  const handleGenerateDescriptions = async () => {
    if (!window.confirm('Generate personalized card descriptions for all content using Gemini AI?')) return;
    try {
      setLoading(true);
      addLog('Starting personalized description generation...', 'info');
      const res = await fetch(`${API_BASE}/admin/generate-descriptions/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ action: 'generate_all', username: selectedUser || undefined })
      });
      if (!res.ok) throw new Error('Description generation request failed.');
      const data = await res.json();
      addLog(`Successfully generated descriptions for ${data.generated_count} items.`, 'success');
      if (data.failed_count > 0) {
        addLog(`Warning: ${data.failed_count} items failed to generate descriptions.`, 'warn');
      }
      showNotification(`Generated ${data.generated_count} personalized descriptions!`, 'success');
      loadDashboardData();
    } catch (err: any) {
      showNotification(err.message || 'Error generating descriptions.', 'error');
      addLog(`Description generation failed: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '30px', maxWidth: '1400px', margin: '0 auto' }}>
      
      {/* Header Bar */}
      <header className="glass-panel" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '16px 30px',
        marginBottom: '30px',
        borderColor: 'rgba(99, 102, 241, 0.15)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            background: 'rgba(99, 102, 241, 0.15)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            padding: '8px',
            borderRadius: '10px',
            display: 'flex'
          }}>
            <Shield style={{ width: '20px', height: '20px', color: '#818cf8' }} />
          </div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 800, color: 'white', letterSpacing: '-0.02em' }}>
              FanPrint Admin Panel
            </h1>
            <p style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)' }}>
              AUTHENTICATED AS: {user.display_name} (@{user.username})
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={loadDashboardData} className="btn btn-secondary btn-sm" disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Sync Data
          </button>
          <button onClick={onLogout} className="btn btn-danger btn-sm">
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </header>

      {/* Dynamic Alerts */}
      {successMsg && (
        <div className="glass-panel" style={{
          background: 'rgba(16, 185, 129, 0.15)',
          borderColor: 'rgba(16, 185, 129, 0.3)',
          color: '#34d399',
          padding: '12px 20px',
          borderRadius: '12px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '13px'
        }}>
          <Check style={{ width: '18px', height: '18px' }} />
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="glass-panel" style={{
          background: 'rgba(239, 68, 68, 0.15)',
          borderColor: 'rgba(239, 68, 68, 0.3)',
          color: '#f87171',
          padding: '12px 20px',
          borderRadius: '12px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '13px'
        }}>
          <X style={{ width: '18px', height: '18px' }} />
          <span>{error}</span>
        </div>
      )}

      {/* Metrics Row */}
      <section style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '20px',
        marginBottom: '30px'
      }}>
        <div className="glass-panel">
          <div className="flex-between" style={{ marginBottom: '14px' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600, uppercase: 'true' }}>Total Seed Content</span>
            <Layers style={{ color: '#818cf8', width: '20px', height: '20px' }} />
          </div>
          <p style={{ fontSize: '32px', fontWeight: 800, color: 'white', fontFamily: 'var(--font-title)' }}>
            {stats.content_count}
          </p>
          <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}>ContentItems in DB</span>
        </div>

        <div className="glass-panel">
          <div className="flex-between" style={{ marginBottom: '14px' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600, uppercase: 'true' }}>Active Fan Profiles</span>
            <Users style={{ color: '#38bdf8', width: '20px', height: '20px' }} />
          </div>
          <p style={{ fontSize: '32px', fontWeight: 800, color: 'white', fontFamily: 'var(--font-title)' }}>
            {stats.user_count}
          </p>
          <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}>Profiles seeded</span>
        </div>

        <div className="glass-panel">
          <div className="flex-between" style={{ marginBottom: '14px' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600, uppercase: 'true' }}>Behavioral Events Logged</span>
            <Activity style={{ color: '#fb7185', width: '20px', height: '20px' }} />
          </div>
          <p style={{ fontSize: '32px', fontWeight: 800, color: 'white', fontFamily: 'var(--font-title)' }}>
            {stats.event_count}
          </p>
          <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}>Impressions, clicks, saves</span>
        </div>

        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div className="flex-between" style={{ marginBottom: '12px' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600, uppercase: 'true' }}>Active Match Phase</span>
            <Radio style={{ color: '#34d399', width: '18px', height: '18px' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <p className="badge badge-cyan" style={{ fontSize: '12px', padding: '4px 10px' }}>
              {stats.active_context?.phase || 'None'}
            </p>
          </div>
          <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginTop: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {stats.active_context?.event_description || 'No live description set.'}
          </p>
        </div>
      </section>

      {/* Workspace Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '8fr 4fr',
        gap: '30px',
        alignItems: 'start'
      }}>
        
        {/* Main Content Area: Table of items / Users */}
        <section className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--color-border)', paddingBottom: '2px', gap: '8px' }}>
            <button 
              onClick={() => setActiveTab('content')} 
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === 'content' ? '2px solid var(--color-purple)' : '2px solid transparent',
                color: activeTab === 'content' ? 'white' : 'var(--color-text-secondary)',
                padding: '8px 16px',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '13px',
                transition: 'all 0.2s',
                outline: 'none'
              }}
            >
              Content Library
            </button>
            <button 
              onClick={() => setActiveTab('users')} 
              style={{
                background: 'none', border: 'none',
                borderBottom: activeTab === 'users' ? '2px solid var(--color-purple)' : '2px solid transparent',
                color: activeTab === 'users' ? 'white' : 'var(--color-text-secondary)',
                padding: '8px 16px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', transition: 'all 0.2s', outline: 'none'
              }}
            >
              User Profiles
            </button>
            <button 
              onClick={() => setActiveTab('simulator')} 
              style={{
                background: 'none', border: 'none',
                borderBottom: activeTab === 'simulator' ? '2px solid #f59e0b' : '2px solid transparent',
                color: activeTab === 'simulator' ? '#f59e0b' : 'var(--color-text-secondary)',
                padding: '8px 16px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', transition: 'all 0.2s', outline: 'none'
              }}
            >
              Feed Simulator
            </button>
            <button 
              onClick={async () => {
                setActiveTab('heatmap');
                if (!analyticsData) {
                  setAnalyticsLoading(true);
                  try {
                    const res = await fetch(`${API_BASE}/admin/platform-analytics/`, { headers: { 'Authorization': `Bearer ${token}` } });
                    const data = await res.json();
                    setAnalyticsData(data);
                  } catch (e) { console.error(e); }
                  finally { setAnalyticsLoading(false); }
                }
              }} 
              style={{
                background: 'none', border: 'none',
                borderBottom: activeTab === 'heatmap' ? '2px solid #10b981' : '2px solid transparent',
                color: activeTab === 'heatmap' ? '#10b981' : 'var(--color-text-secondary)',
                padding: '8px 16px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', transition: 'all 0.2s', outline: 'none'
              }}
            >
              DNA Heatmap
            </button>
          </div>

          {activeTab === 'content' && (
            <>
              <div className="flex-between">
                <div>
                  <h2 style={{ fontSize: '18px', color: 'white', letterSpacing: '-0.02em' }}>Content Library</h2>
                  <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Add, edit, or delete items in the sports feed</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={handleOpenCreateModal} className="btn btn-primary btn-sm">
                    <PlusCircle className="w-4 h-4" /> Create Content Card
                  </button>
                  <button 
                    onClick={handleAutoTagContent} 
                    className="btn btn-secondary btn-sm"
                    style={{ borderColor: 'rgba(34, 197, 94, 0.3)', color: '#86efac' }}
                    disabled={loading || contentList.length === 0}
                    title="Auto-tag all content with Gemini AI"
                  >
                    <Zap className="w-4 h-4" /> Auto-Tag
                  </button>
                  <button 
                    onClick={handleGenerateDescriptions} 
                    className="btn btn-secondary btn-sm"
                    style={{ borderColor: 'rgba(168, 85, 247, 0.3)', color: '#d8b4fe' }}
                    disabled={loading || contentList.length === 0}
                    title="Generate personalized descriptions with Gemini AI"
                  >
                    <Terminal className="w-4 h-4" /> Gen Desc
                  </button>
                </div>
              </div>

              <div className="admin-table-container">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '60px' }}>ID</th>
                      <th>Title & Description</th>
                      <th style={{ width: '120px' }}>Format</th>
                      <th style={{ width: '220px' }}>DNA Weights</th>
                      <th style={{ width: '120px' }}>Entities</th>
                      <th style={{ width: '100px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contentList.map((item) => (
                      <tr key={item.id}>
                        <td className="text-mono" style={{ color: 'var(--color-text-muted)' }}>#{item.id}</td>
                        <td>
                          <div style={{ fontWeight: 600, color: 'white', marginBottom: '4px', fontSize: '13.5px' }}>{item.title}</div>
                          <div style={{ color: 'var(--color-text-secondary)', fontSize: '11.5px', lineHeight: 1.4, maxWidth: '400px', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                            {item.description}
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-zinc">{item.format}</span>
                          <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                            Timing: {item.timing}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px', fontSize: '10px', fontFamily: 'var(--font-mono)' }}>
                            <div>T: <span style={{ color: '#818cf8' }}>{item.weights.tactics.toFixed(1)}</span></div>
                            <div>P: <span style={{ color: '#818cf8' }}>{item.weights.players.toFixed(1)}</span></div>
                            <div>C: <span style={{ color: '#f87171' }}>{item.weights.controversy.toFixed(1)}</span></div>
                            <div>Co: <span style={{ color: '#34d399' }}>{item.weights.comedy.toFixed(1)}</span></div>
                            <div>F: <span style={{ color: '#38bdf8' }}>{item.weights.fantasy.toFixed(1)}</span></div>
                            <div>N: <span style={{ color: '#fb7185' }}>{item.weights.narrative.toFixed(1)}</span></div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
                            {item.entities && item.entities.map((ent, idx) => (
                              <span key={idx} className="badge badge-zinc" style={{ fontSize: '9px', padding: '2px 4px' }}>
                                {ent}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button onClick={() => handleOpenEditModal(item)} className="btn btn-secondary btn-sm" style={{ padding: '6px' }}>
                              <Edit style={{ width: '12px', height: '12px' }} />
                            </button>
                            <button onClick={() => handleDeleteContent(item.id)} className="btn btn-danger btn-sm" style={{ padding: '6px' }}>
                              <Trash2 style={{ width: '12px', height: '12px' }} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {contentList.length === 0 && (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-secondary)' }}>
                          No content items in the database. Use 'Reset & Seed' on the right panel to initialize.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'users' && (
            <>
              <div className="flex-between">
                <div>
                  <h2 style={{ fontSize: '18px', color: 'white', letterSpacing: '-0.02em' }}>User Profiles</h2>
                  <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Manage accounts and view active Fan DNA vectors</p>
                </div>
              </div>

              <div className="admin-table-container">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>User Info</th>
                      <th>Email</th>
                      <th>DNA Weights</th>
                      <th>Secondary Axes</th>
                      <th style={{ width: '220px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersList.map((usr) => (
                      <tr key={usr.username}>
                        <td>
                          <div style={{ fontWeight: 600, color: 'white', fontSize: '13.5px' }}>{usr.display_name}</div>
                          <div className="text-mono" style={{ color: 'var(--color-text-secondary)', fontSize: '11px' }}>@{usr.username}</div>
                          {usr.is_admin && <span className="badge badge-purple" style={{ fontSize: '8px', padding: '1px 4px', marginTop: '4px' }}>Admin</span>}
                        </td>
                        <td className="text-mono" style={{ color: 'var(--color-text-secondary)' }}>
                          {usr.email || <span style={{ color: 'var(--color-text-muted)', fontStyle: 'italic' }}>no email</span>}
                        </td>
                        <td>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px', fontSize: '10px', fontFamily: 'var(--font-mono)' }}>
                            <div>T: <span style={{ color: '#818cf8' }}>{usr.dna.tactics.toFixed(2)}</span></div>
                            <div>P: <span style={{ color: '#818cf8' }}>{usr.dna.players.toFixed(2)}</span></div>
                            <div>C: <span style={{ color: '#f87171' }}>{usr.dna.controversy.toFixed(2)}</span></div>
                            <div>Co: <span style={{ color: '#34d399' }}>{usr.dna.comedy.toFixed(2)}</span></div>
                            <div>F: <span style={{ color: '#38bdf8' }}>{usr.dna.fantasy.toFixed(2)}</span></div>
                            <div>N: <span style={{ color: '#fb7185' }}>{usr.dna.narrative.toFixed(2)}</span></div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '10px', fontFamily: 'var(--font-mono)' }}>
                            <div>Intensity: <span style={{ color: '#eab308' }}>{usr.secondary.intensity.toFixed(2)}</span></div>
                            <div>Freshness: <span style={{ color: '#06b6d4' }}>{usr.secondary.freshness_tolerance.toFixed(2)}</span></div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                            <button 
                              onClick={() => handleSimulateBehavior(usr.username, 'stat_nerd_clicks')} 
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '4px 8px', fontSize: '9px', borderColor: 'rgba(99, 102, 241, 0.3)' }}
                              title="Simulate Stat Nerd Clicks"
                            >
                              +Stat Nerd
                            </button>
                            <button 
                              onClick={() => handleSimulateBehavior(usr.username, 'meme_fan_clicks')} 
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '4px 8px', fontSize: '9px', borderColor: 'rgba(244, 63, 94, 0.3)' }}
                              title="Simulate Meme Fan Clicks"
                            >
                              +Meme Fan
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {usersList.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-secondary)' }}>
                          No users found. Use 'Reset & Seed' to initialize.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ====== FEED SIMULATOR TAB ====== */}
          {activeTab === 'simulator' && (
            <>
              <div className="flex-between">
                <div>
                  <h2 style={{ fontSize: '18px', color: 'white', letterSpacing: '-0.02em' }}>Feed Reach Simulator</h2>
                  <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Preview how a hypothetical content item would rank across all user profiles</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                {/* Controls */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label>Content Title</label>
                    <input type="text" value={simTitle} onChange={e => setSimTitle(e.target.value)} placeholder="Simulated content title..." />
                  </div>
                  <div>
                    <label>Timing Context</label>
                    <select value={simTiming} onChange={e => setSimTiming(e.target.value)}>
                      <option value="live">Live</option>
                      <option value="pre-match">Pre-Match</option>
                      <option value="toss">Toss</option>
                      <option value="VAR_review">VAR Review</option>
                      <option value="innings_break">Innings Break</option>
                      <option value="post-match">Post-Match</option>
                      <option value="celebrations">Celebrations</option>
                    </select>
                  </div>
                  <div>
                    <label>Quality Score: <strong style={{ color: '#818cf8' }}>{simQuality.toFixed(2)}</strong></label>
                    <input type="range" min={0} max={1} step={0.05} value={simQuality} onChange={e => setSimQuality(+e.target.value)} />
                  </div>

                  {/* Trait Weight Sliders */}
                  <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '12px' }}>
                    <p style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>DNA Trait Weights</p>
                    {(['tactics', 'players', 'controversy', 'comedy', 'fantasy', 'narrative'] as const).map(dim => (
                      <div key={dim} style={{ marginBottom: '10px' }}>
                        <label>{dim.charAt(0).toUpperCase() + dim.slice(1)}: <strong style={{ color: '#818cf8' }}>{simWeights[dim].toFixed(2)}</strong></label>
                        <input type="range" min={0} max={1} step={0.05}
                          value={simWeights[dim]}
                          onChange={e => setSimWeights(prev => ({ ...prev, [dim]: +e.target.value }))}
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    className="btn btn-primary"
                    disabled={simLoading}
                    onClick={async () => {
                      setSimLoading(true);
                      setSimResults(null);
                      try {
                        const res = await fetch(`${API_BASE}/admin/simulate-feed/`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                          body: JSON.stringify({ title: simTitle, timing: simTiming, quality_score: simQuality, weights: simWeights })
                        });
                        const data = await res.json();
                        setSimResults(data);
                        addLog(`Simulator: ${data.top5_reach}/${data.total_users} users would see this in top-5 (${data.top5_reach_pct}%)`, 'success');
                      } catch (e: any) {
                        addLog(`Simulator error: ${e.message}`, 'error');
                      } finally {
                        setSimLoading(false);
                      }
                    }}
                  >
                    <Zap className="w-4 h-4" /> {simLoading ? 'Simulating...' : 'Run Simulation'}
                  </button>
                </div>

                {/* Results */}
                <div>
                  {simResults ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      {/* Summary stats */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                        {[
                          { label: 'Total Users', value: simResults.total_users, color: '#818cf8' },
                          { label: 'Top-5 Reach', value: `${simResults.top5_reach} (${simResults.top5_reach_pct}%)`, color: '#34d399' },
                          { label: 'Muted By', value: simResults.muted_by, color: '#f87171' },
                        ].map(stat => (
                          <div key={stat.label} className="glass-panel" style={{ padding: '12px', textAlign: 'center', borderColor: 'rgba(255,255,255,0.05)' }}>
                            <p style={{ fontSize: '18px', fontWeight: 800, color: stat.color }}>{stat.value}</p>
                            <p style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>{stat.label}</p>
                          </div>
                        ))}
                      </div>

                      {/* Per-user result table */}
                      <div className="admin-table-container" style={{ maxHeight: '320px' }}>
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>User</th>
                              <th>Score</th>
                              <th>Rank</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {simResults.results.map((r: any) => (
                              <tr key={r.username}>
                                <td><div style={{ fontWeight: 600, color: 'white', fontSize: '12px' }}>{r.display_name}</div><div className="text-mono" style={{ color: 'var(--color-text-muted)', fontSize: '10px' }}>@{r.username}</div></td>
                                <td className="text-mono" style={{ color: '#818cf8' }}>{r.score?.toFixed(2) ?? '—'}</td>
                                <td className="text-mono" style={{ color: 'var(--color-text-secondary)' }}>#{r.rank ?? '—'}</td>
                                <td>
                                  <span className={`badge ${r.status === 'muted' ? 'badge-red' : r.in_top5 ? 'badge-green' : 'badge-cyan'}`} style={{ fontSize: '10px' }}>
                                    {r.status === 'muted' ? '🔇 Muted' : r.in_top5 ? '⭐ Top-5' : 'Shown'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div style={{ height: '200px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', gap: '12px' }}>
                      <Zap style={{ width: '32px', height: '32px', opacity: 0.3 }} />
                      <p style={{ fontSize: '12px', fontFamily: 'var(--font-mono)' }}>Configure weights and run simulation</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ====== PLATFORM DNA HEATMAP TAB ====== */}
          {activeTab === 'heatmap' && (
            <>
              <div className="flex-between">
                <div>
                  <h2 style={{ fontSize: '18px', color: 'white', letterSpacing: '-0.02em' }}>Platform DNA Heatmap</h2>
                  <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Visualise where user demand exceeds content supply across all 6 DNA traits</p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={async () => {
                  setAnalyticsLoading(true);
                  try {
                    const res = await fetch(`${API_BASE}/admin/platform-analytics/`, { headers: { 'Authorization': `Bearer ${token}` } });
                    setAnalyticsData(await res.json());
                  } catch(e) { console.error(e); }
                  finally { setAnalyticsLoading(false); }
                }}>
                  <RefreshCw className={`w-3.5 h-3.5 ${analyticsLoading ? 'animate-spin' : ''}`} /> Refresh
                </button>
              </div>

              {analyticsLoading && <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}>Loading analytics...</div>}

              {analyticsData && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* Summary */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                    {[
                      { label: 'Total Users', value: analyticsData.user_count, color: '#818cf8' },
                      { label: 'Content Items', value: analyticsData.content_count, color: '#38bdf8' },
                      { label: 'Demand Gaps Found', value: analyticsData.content_gaps?.length || 0, color: '#f59e0b' },
                    ].map(s => (
                      <div key={s.label} className="glass-panel" style={{ padding: '14px', borderColor: 'rgba(255,255,255,0.05)' }}>
                        <p style={{ fontSize: '26px', fontWeight: 800, color: s.color }}>{s.value}</p>
                        <p style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>{s.label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Trait comparison bars */}
                  <div className="glass-panel" style={{ padding: '20px', borderColor: 'rgba(255,255,255,0.05)' }}>
                    <p style={{ fontSize: '12px', fontWeight: 700, color: 'white', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>
                      User Demand vs Content Supply
                    </p>
                    {(['tactics', 'players', 'controversy', 'comedy', 'fantasy', 'narrative'] as const).map(dim => {
                      const userVal = (analyticsData.user_avg_dna?.[dim] || 0) * 100;
                      const contentVal = (analyticsData.content_avg_weights?.[dim] || 0) * 100;
                      const gap = userVal - contentVal;
                      const isGap = gap > 10;
                      return (
                        <div key={dim} style={{ marginBottom: '16px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 600, color: isGap ? '#f59e0b' : 'white', textTransform: 'capitalize' }}>
                              {dim} {isGap ? '⚠ Gap' : ''}
                            </span>
                            <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--color-text-secondary)' }}>
                              Users {userVal.toFixed(0)}% · Content {contentVal.toFixed(0)}%
                            </span>
                          </div>
                          <div style={{ position: 'relative', height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', overflow: 'hidden' }}>
                            <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${contentVal}%`, background: '#6366f1', borderRadius: '6px', opacity: 0.7 }} />
                            <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${userVal}%`, background: isGap ? '#f59e0b' : '#10b981', borderRadius: '6px', opacity: 0.5 }} />
                          </div>
                          <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
                            <span style={{ fontSize: '9px', color: '#6366f1', fontFamily: 'var(--font-mono)' }}>■ Content</span>
                            <span style={{ fontSize: '9px', color: isGap ? '#f59e0b' : '#10b981', fontFamily: 'var(--font-mono)' }}>■ Users</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Gap alerts */}
                  {analyticsData.content_gaps?.length > 0 && (
                    <div className="glass-panel" style={{ padding: '16px', borderColor: 'rgba(245, 158, 11, 0.2)', background: 'rgba(245, 158, 11, 0.05)' }}>
                      <p style={{ fontSize: '11px', fontWeight: 700, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>
                        ⚠ Content Demand Gaps
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {analyticsData.content_gaps.map((gap: any) => (
                          <div key={gap.trait} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(245,158,11,0.1)', padding: '8px 12px', borderRadius: '8px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 600, color: 'white', textTransform: 'capitalize' }}>{gap.trait}</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span className={`badge ${gap.severity === 'high' ? 'badge-red' : 'badge-cyan'}`} style={{ fontSize: '9px' }}>
                                {gap.severity.toUpperCase()} PRIORITY
                              </span>
                              <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: '#f59e0b' }}>+{(gap.gap * 100).toFixed(0)}% under-served</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </section>

        {/* Sidebar Controls Panel: Match Context, Persona Simulator, Logs, and Database Control */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Match Context Live controller */}
          <section className="glass-panel" style={{ borderColor: 'rgba(52, 211, 153, 0.2)', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <Radio style={{ color: '#34d399', width: '18px', height: '18px' }} />
              <h2 style={{ fontSize: '15px', color: 'white' }}>Live Match Controller</h2>
            </div>
            
            <form onSubmit={handleUpdateMatchContext} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label>Match Name</label>
                <input 
                  type="text" 
                  value={matchName} 
                  onChange={(e) => setMatchName(e.target.value)} 
                />
              </div>

              <div className="grid-2">
                <div>
                  <label>Status</label>
                  <select value={matchStatus} onChange={(e) => setMatchStatus(e.target.value)}>
                    <option value="pre-match">Pre-Match</option>
                    <option value="live">Live Match</option>
                    <option value="innings_break">Innings Break</option>
                    <option value="post-match">Post-Match</option>
                  </select>
                </div>
                <div>
                  <label>Game Phase</label>
                  <select value={matchPhase} onChange={(e) => setMatchPhase(e.target.value)}>
                    <option value="toss">Toss Ceremony</option>
                    <option value="powerplay">Powerplay Overs</option>
                    <option value="VAR_review">VAR Review / Decision</option>
                    <option value="innings_break">Mid-innings analysis</option>
                    <option value="last_over">Nail-biting Last Over</option>
                    <option value="celebrations">Celebrations & Trophy</option>
                  </select>
                </div>
              </div>

              <div>
                <label>Ticker Description</label>
                <textarea 
                  value={matchDesc} 
                  onChange={(e) => setMatchDesc(e.target.value)}
                  placeholder="e.g. Dynamic VAR review: stumping Virat Kohli. Intense stadium emotions..."
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '8px', fontSize: '12px' }}>
                Broadcast Live Context Update
              </button>
            </form>
          </section>

          {/* Persona Simulator */}
          <section className="glass-panel" style={{ borderColor: 'rgba(236, 72, 153, 0.2)', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <Play style={{ color: '#ec4899', width: '18px', height: '18px' }} />
              <h2 style={{ fontSize: '15px', color: 'white' }}>Persona Simulator</h2>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginBottom: '12px', lineHeight: 1.4 }}>
              Simulate standard fan behavior for a chosen user profile. This generates interactions that adjust their Fan DNA weights.
            </p>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label>Target User</label>
                <select 
                  value={selectedUser} 
                  onChange={(e) => setSelectedUser(e.target.value)}
                  style={{ fontSize: '13px' }}
                >
                  <option value="">-- Select Target User --</option>
                  {usersList.map((usr) => (
                    <option key={usr.username} value={usr.username}>
                      {usr.display_name} (@{usr.username})
                    </option>
                  ))}
                </select>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button 
                  onClick={() => {
                    if (!selectedUser) {
                      alert('Please select a target user first.');
                      return;
                    }
                    handleSimulateBehavior(selectedUser, 'stat_nerd_clicks');
                  }} 
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'flex', flexDirection: 'column', padding: '8px', height: 'auto', gap: '2px', alignItems: 'center' }}
                >
                  <span style={{ fontWeight: 700, color: '#818cf8', fontSize: '11px' }}>+Stat Nerd</span>
                  <span style={{ fontSize: '8px', color: 'var(--color-text-muted)' }}>Tactics/Stats</span>
                </button>
                
                <button 
                  onClick={() => {
                    if (!selectedUser) {
                      alert('Please select a target user first.');
                      return;
                    }
                    handleSimulateBehavior(selectedUser, 'meme_fan_clicks');
                  }} 
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'flex', flexDirection: 'column', padding: '8px', height: 'auto', gap: '2px', alignItems: 'center' }}
                >
                  <span style={{ fontWeight: 700, color: '#f43f5e', fontSize: '11px' }}>+Meme Fan</span>
                  <span style={{ fontSize: '8px', color: 'var(--color-text-muted)' }}>Comedy/Drama</span>
                </button>
              </div>
            </div>
          </section>

          {/* Activity Log Stream */}
          <section className="glass-panel" style={{ borderColor: 'rgba(255, 255, 255, 0.1)', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="flex-between">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Terminal style={{ color: 'var(--color-text-secondary)', width: '18px', height: '18px' }} />
                <h2 style={{ fontSize: '15px', color: 'white' }}>Demo Activity Log</h2>
              </div>
              <button 
                onClick={() => setLogs([])} 
                className="btn btn-secondary btn-sm" 
                style={{ padding: '2px 8px', fontSize: '9px', height: '22px' }}
              >
                Clear
              </button>
            </div>
            
            <div style={{
              background: '#040406',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              borderRadius: '10px',
              padding: '10px',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              minHeight: '160px',
              maxHeight: '220px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column-reverse',
              gap: '6px'
            }}>
              {logs.map((log) => {
                let color = '#a1a1aa'; // default info
                if (log.type === 'success') color = '#34d399';
                if (log.type === 'warn') color = '#fbbf24';
                if (log.type === 'error') color = '#f87171';
                
                return (
                  <div key={log.id} style={{ lineBreak: 'anywhere', lineHeight: '1.4' }}>
                    <span style={{ color: '#52525b', marginRight: '6px' }}>[{log.time}]</span>
                    <span style={{ color }}>{log.message}</span>
                  </div>
                );
              })}
              {logs.length === 0 && (
                <div style={{ color: 'var(--color-text-muted)', fontStyle: 'italic', textAlign: 'center', margin: 'auto 0' }}>
                  Log stream is empty.
                </div>
              )}
            </div>
          </section>

          {/* Seed Panel */}
          <section className="glass-panel" style={{ borderColor: 'rgba(99, 102, 241, 0.2)', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <Database style={{ color: '#818cf8', width: '18px', height: '18px' }} />
              <h2 style={{ fontSize: '15px', color: 'white' }}>System Re-seed Controls</h2>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginBottom: '12px', lineHeight: 1.4 }}>
              Purges all User Profiles, Content Items, and events logs, then automatically regenerates clean default accounts (`stat_nerd`, `meme_fan`, `admin`) and seeds the content library.
            </p>
            
            <div style={{ marginBottom: '14px', borderTop: '1px solid var(--color-border)', paddingTop: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'white' }}>Custom Content Seed (JSON)</span>
                <button 
                  onClick={downloadTemplate} 
                  type="button"
                  style={{ background: 'none', border: 'none', color: '#818cf8', fontSize: '10px', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: '3px' }}
                >
                  Download Template
                </button>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <input 
                  type="file" 
                  accept=".json" 
                  onChange={handleFileChange} 
                  id="seed-file-input"
                  style={{ display: 'none' }}
                />
                <label 
                  htmlFor="seed-file-input" 
                  style={{ 
                    display: 'block', 
                    padding: '8px 12px', 
                    background: 'rgba(255, 255, 255, 0.03)', 
                    border: '1px dashed var(--color-border)', 
                    borderRadius: '6px', 
                    fontSize: '11px', 
                    textAlign: 'center', 
                    cursor: 'pointer', 
                    color: customSeedFile ? '#818cf8' : 'var(--color-text-muted)',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.borderColor = '#818cf8'; e.currentTarget.style.background = 'rgba(129, 140, 248, 0.05)'; }}
                  onMouseOut={(e) => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)'; }}
                >
                  {customSeedFile ? `Selected: ${customSeedFile.name}` : 'Choose Custom JSON File'}
                </label>
                
                {customSeedItems && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 8px', background: 'rgba(34, 197, 94, 0.05)', borderRadius: '4px', border: '1px solid rgba(34, 197, 94, 0.2)' }}>
                    <span style={{ fontSize: '10px', color: '#4ade80' }}>✓ {customSeedItems.length} items loaded</span>
                    <button 
                      onClick={() => { setCustomSeedFile(null); setCustomSeedItems(null); setParseError(null); }}
                      style={{ background: 'none', border: 'none', color: '#f87171', fontSize: '10px', cursor: 'pointer', padding: '0 4px' }}
                    >
                      Clear
                    </button>
                  </div>
                )}
                
                {parseError && (
                  <div style={{ padding: '6px 8px', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '4px', border: '1px solid rgba(239, 68, 68, 0.2)', fontSize: '10px', color: '#f87171' }}>
                    Error: {parseError}
                  </div>
                )}
              </div>
            </div>

            <button onClick={handleSystemReset} className="btn btn-secondary btn-sm" style={{ width: '100%', borderColor: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
              <RefreshCw className="w-3 h-3" style={{ marginRight: '6px' }} /> Purge & Seed Database
            </button>
          </section>

        </div>
      </div>

      {/* Edit / Create Content Item Modal Dialog */}
      {showModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content" style={{ padding: '30px' }}>
            <div className="flex-between" style={{ marginBottom: '24px', borderBottom: '1px solid var(--color-border)', paddingBottom: '12px' }}>
              <h2 style={{ fontSize: '18px', color: 'white' }}>
                {editingItem ? `Edit Content Item #${editingItem.id}` : 'Create Content Item'}
              </h2>
              <button 
                onClick={() => setShowModal(false)} 
                className="btn btn-secondary" 
                style={{ padding: '6px', borderRadius: '50%' }}
              >
                <X style={{ width: '16px', height: '16px' }} />
              </button>
            </div>

            <form onSubmit={handleSaveContentItem} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label>Title</label>
                <input 
                  type="text" 
                  value={formTitle} 
                  onChange={(e) => setFormTitle(e.target.value)} 
                  placeholder="e.g. Siraj Mocking Chahal boundary slide"
                  required
                />
              </div>

              <div>
                <label>Description</label>
                <textarea 
                  value={formDesc} 
                  onChange={(e) => setFormDesc(e.target.value)} 
                  placeholder="Brief summary detailing why fans should care about this item..."
                  required
                />
              </div>

              <div className="grid-2">
                <div>
                  <label>Format</label>
                  <select value={formFormat} onChange={(e) => setFormFormat(e.target.value)}>
                    <option value="short_video">Short Video</option>
                    <option value="stat_card">Stat Card / Chart</option>
                    <option value="article">Article / Recap</option>
                    <option value="poll">Poll / Debate</option>
                    <option value="meme">Meme / Reaction</option>
                    <option value="thread">Thread / Retrospective</option>
                  </select>
                </div>
                <div>
                  <label>Timing Category</label>
                  <select value={formTiming} onChange={(e) => setFormTiming(e.target.value)}>
                    <option value="pre-match">Pre-Match</option>
                    <option value="live">Live Game</option>
                    <option value="innings_break">Innings Break</option>
                    <option value="post-match">Post-Match</option>
                  </select>
                </div>
              </div>

              <div className="grid-2">
                <div>
                  <label>Media Type</label>
                  <select value={formMediaType} onChange={(e) => setFormMediaType(e.target.value)}>
                    <option value="image">Static Image</option>
                    <option value="video">MP4 Video</option>
                    <option value="tactics_board">Interactive Tactics Board</option>
                  </select>
                </div>
                <div>
                  <label>Media Mock ID / URL</label>
                  <input 
                    type="text" 
                    value={formMediaUrl} 
                    onChange={(e) => setFormMediaUrl(e.target.value)} 
                    placeholder="e.g. tactics_death_bowling"
                  />
                </div>
              </div>

              <div>
                <label>Entities (Comma-separated)</label>
                <input 
                  type="text" 
                  value={formEntities} 
                  onChange={(e) => setFormEntities(e.target.value)} 
                  placeholder="e.g. Virat Kohli, RCB, Faf du Plessis"
                />
              </div>

              <div className="grid-2">
                <div>
                  <label>Quality Score ({formQuality})</label>
                  <input 
                    type="range" 
                    min="0.0" 
                    max="1.0" 
                    step="0.05"
                    value={formQuality} 
                    onChange={(e) => setFormQuality(Number(e.target.value))} 
                  />
                </div>
                <div>
                  <label>Social Lift ({formSocialLift})</label>
                  <input 
                    type="range" 
                    min="0.0" 
                    max="1.0" 
                    step="0.05"
                    value={formSocialLift} 
                    onChange={(e) => setFormSocialLift(Number(e.target.value))} 
                  />
                </div>
              </div>

              {/* Weights sliders */}
              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '20px' }}>
                <h3 style={{ fontSize: '13px', color: 'white', marginBottom: '14px', fontWeight: 600 }}>
                  Fan DNA Weights mapping
                </h3>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label>Tactics weight: {wTactics.toFixed(2)}</label>
                    <input 
                      type="range" min="0" max="1" step="0.05" 
                      value={wTactics} onChange={(e) => setWTactics(Number(e.target.value))} 
                    />
                  </div>
                  <div>
                    <label>Players weight: {wPlayers.toFixed(2)}</label>
                    <input 
                      type="range" min="0" max="1" step="0.05" 
                      value={wPlayers} onChange={(e) => setWPlayers(Number(e.target.value))} 
                    />
                  </div>
                  <div>
                    <label>Controversy weight: {wControversy.toFixed(2)}</label>
                    <input 
                      type="range" min="0" max="1" step="0.05" 
                      value={wControversy} onChange={(e) => setWControversy(Number(e.target.value))} 
                    />
                  </div>
                  <div>
                    <label>Comedy weight: {wComedy.toFixed(2)}</label>
                    <input 
                      type="range" min="0" max="1" step="0.05" 
                      value={wComedy} onChange={(e) => setWComedy(Number(e.target.value))} 
                    />
                  </div>
                  <div>
                    <label>Fantasy weight: {wFantasy.toFixed(2)}</label>
                    <input 
                      type="range" min="0" max="1" step="0.05" 
                      value={wFantasy} onChange={(e) => setWFantasy(Number(e.target.value))} 
                    />
                  </div>
                  <div>
                    <label>Narrative weight: {wNarrative.toFixed(2)}</label>
                    <input 
                      type="range" min="0" max="1" step="0.05" 
                      value={wNarrative} onChange={(e) => setWNarrative(Number(e.target.value))} 
                    />
                  </div>
                </div>
              </div>

              {/* Secondary Weights */}
              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '20px' }}>
                <h3 style={{ fontSize: '13px', color: 'white', marginBottom: '14px', fontWeight: 600 }}>
                  Secondary Axes mapping
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label>Intensity (Snack vs Dense): {wIntensity.toFixed(2)}</label>
                    <input 
                      type="range" min="0" max="1" step="0.05" 
                      value={wIntensity} onChange={(e) => setWIntensity(Number(e.target.value))} 
                    />
                  </div>
                  <div>
                    <label>Freshness (Breaking vs Evergreen): {wFreshness.toFixed(2)}</label>
                    <input 
                      type="range" min="0" max="1" step="0.05" 
                      value={wFreshness} onChange={(e) => setWFreshness(Number(e.target.value))} 
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', borderTop: '1px solid var(--color-border)', paddingTop: '20px' }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
