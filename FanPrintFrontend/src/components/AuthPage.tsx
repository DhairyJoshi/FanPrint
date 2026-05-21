import React, { useState } from 'react';
import { Trophy, ShieldAlert, User, Lock, ArrowRight, Eye, EyeOff, Mail } from 'lucide-react';

interface AuthPageProps {
  onAuthSuccess: (user: any, token: string, isNewUser: boolean) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const API_BASE = 'http://localhost:8000/api';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const cleanUsername = username.trim().toLowerCase();
    const cleanDisplayName = displayName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanUsername || !password) {
      setError('Username and password are required');
      setLoading(false);
      return;
    }

    if (!isLogin && (!cleanDisplayName || !cleanEmail)) {
      setError('Display name and email are required for signup');
      setLoading(false);
      return;
    }

    if (!isLogin && (!cleanEmail.includes('@') || !cleanEmail.includes('.'))) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    try {
      const endpoint = isLogin ? `${API_BASE}/login/` : `${API_BASE}/signup/`;
      const body = isLogin 
        ? { username: cleanUsername, password } 
        : { username: cleanUsername, display_name: cleanDisplayName, email: cleanEmail, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      if (data.status === 'success' && data.user && data.token) {
        onAuthSuccess(data.user, data.token, !isLogin);
      } else {
        throw new Error('Invalid server response');
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (presetUser: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: presetUser, password: 'password123' }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      if (data.status === 'success' && data.user && data.token) {
        onAuthSuccess(data.user, data.token, false);
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-dark-bg grid-bg px-4 py-12">
      <div className="w-full max-w-md flex flex-col gap-6">
        
        {/* App Logo/Header */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl">
            <Trophy className="w-8 h-8 text-brand-purple" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-wider text-white uppercase m-0 leading-none">
              FANPRINT
            </h1>
            <p className="text-[10px] text-gray-400 font-mono mt-2 tracking-widest uppercase">
              Sports Content Personalization Engine
            </p>
          </div>
        </div>

        {/* Auth Box */}
        <div className="glass-panel p-8 rounded-2xl border border-zinc-800 flex flex-col gap-6">
          <div className="flex justify-between items-center border-b border-zinc-800/80 pb-4">
            <h2 className="text-lg font-bold text-gray-200">
              {isLogin ? 'Sign In' : 'Create Account'}
            </h2>
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
                setUsername('');
                setDisplayName('');
                setEmail('');
                setPassword('');
              }}
              className="text-xs text-brand-cyan hover:underline bg-transparent border-0 cursor-pointer"
            >
              {isLogin ? 'Need an account?' : 'Already have an account?'}
            </button>
          </div>

          {error && (
            <div className="bg-red-950/20 border border-red-500/20 rounded-xl p-3 text-xs text-red-400 text-left flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Username */}
            <div className="flex flex-col gap-1.5 text-left">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  placeholder="e.g. janesmith"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                  className="w-full bg-zinc-950 border border-zinc-800 text-gray-300 pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none focus:border-brand-purple focus:ring-1 focus:ring-brand-purple transition-all duration-200"
                />
              </div>
            </div>

            {/* Display Name (Signup Only) */}
            {!isLogin && (
              <div className="flex flex-col gap-1.5 text-left">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Display Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="e.g. Jane Smith"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    disabled={loading}
                    className="w-full bg-zinc-950 border border-zinc-800 text-gray-300 pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none focus:border-brand-purple focus:ring-1 focus:ring-brand-purple transition-all duration-200"
                  />
                </div>
              </div>
            )}

            {/* Email (Signup Only) */}
            {!isLogin && (
              <div className="flex flex-col gap-1.5 text-left">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="email"
                    placeholder="e.g. jane@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    className="w-full bg-zinc-950 border border-zinc-800 text-gray-300 pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none focus:border-brand-purple focus:ring-1 focus:ring-brand-purple transition-all duration-200"
                  />
                </div>
              </div>
            )}

            {/* Password */}
            <div className="flex flex-col gap-1.5 text-left">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="w-full bg-zinc-950 border border-zinc-800 text-gray-300 pl-10 pr-10 py-2.5 rounded-xl text-sm outline-none focus:border-brand-purple focus:ring-1 focus:ring-brand-purple transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-gray-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full flex items-center justify-center gap-2 bg-zinc-100 hover:bg-white text-zinc-950 py-3 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : isLogin ? 'Sign In' : 'Create Account'}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </div>

        {/* Quick Access for Judges / Testing */}
        <div className="glass-panel p-6 rounded-2xl border border-zinc-800/80 flex flex-col gap-3 text-left">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
            Demo Persona Quick Sign-in
          </span>
          <p className="text-[11px] text-gray-400 leading-normal">
            Bypass typing and immediately log in as one of the pre-configured database personas using password <code className="bg-zinc-900 border border-zinc-800 px-1 py-0.5 rounded text-gray-300 font-mono">password123</code>.
          </p>
          <div className="flex flex-wrap gap-2 mt-1">
            <button
              onClick={() => handleQuickLogin('stat_nerd')}
              disabled={loading}
              className="flex-1 text-xs bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800 text-gray-300 py-2 px-3 rounded-lg font-semibold transition-all cursor-pointer"
            >
              Stat Nerd
            </button>
            <button
              onClick={() => handleQuickLogin('meme_fan')}
              disabled={loading}
              className="flex-1 text-xs bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800 text-gray-300 py-2 px-3 rounded-lg font-semibold transition-all cursor-pointer"
            >
              Meme Fan
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
