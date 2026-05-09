import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Hexagon } from 'lucide-react';

export default function Login() {
  const [role, setRole] = useState('mentor');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      let email = identifier;
      if (role === 'student') {
        email = `${identifier}@forge.local`;
      }

      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) throw authError;

      // FETCH ACTUAL ROLE FROM DB for reliable redirection
      const { data: userData } = await supabase
        .from('users')
        .select('role')
        .eq('id', data.user.id)
        .single();

      const actualRole = userData?.role || data.user.user_metadata?.role || role;

      // On success, redirect based on ACTUAL role
      if (actualRole === 'mentor') {
        navigate('/dashboard');
      } else {
        navigate('/me/attendance');
      }
    } catch (err) {
      setError(err.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <div className="w-full max-w-[440px] bg-surface bg-[image:var(--card-gradient)] rounded-2xl shadow-[var(--shadow-card)] p-8 md:p-12 relative overflow-hidden">
        
        {/* Logo and Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 bg-surface-raised rounded-xl border border-border-default flex items-center justify-center mb-4">
            <Hexagon className="w-6 h-6 text-accent-glow" />
          </div>
          <h1 className="text-h2 text-fg-primary">ForgeTrack</h1>
          <p className="text-body-sm text-fg-secondary mt-1">Sign in to your account</p>
        </div>

        {/* Role Toggle */}
        <div className="flex bg-surface-inset p-1 rounded-lg mb-8 border border-border-subtle">
          <button
            type="button"
            className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
              role === 'mentor'
                ? 'bg-surface-raised text-fg-primary shadow-sm border border-border-default'
                : 'text-fg-secondary hover:text-fg-primary'
            }`}
            onClick={() => setRole('mentor')}
          >
            Mentor Login
          </button>
          <button
            type="button"
            className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
              role === 'student'
                ? 'bg-surface-raised text-fg-primary shadow-sm border border-border-default'
                : 'text-fg-secondary hover:text-fg-primary'
            }`}
            onClick={() => setRole('student')}
          >
            Student Login
          </button>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-2">
            <label className="block text-label text-fg-secondary">
              {role === 'mentor' ? 'EMAIL ADDRESS' : 'USN'}
            </label>
            <input
              type={role === 'mentor' ? 'email' : 'text'}
              required
              className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-3 text-fg-primary text-sm focus:border-accent-glow focus:shadow-[0_0_0_3px_rgba(99,102,241,0.25)] focus:outline-none transition-all placeholder:text-fg-tertiary"
              placeholder={role === 'mentor' ? 'name@theboringpeople.in' : '4SH24CS...'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
          </div>
          
          <div className="space-y-2">
            <label className="block text-label text-fg-secondary">PASSWORD</label>
            <input
              type="password"
              required
              className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-3 text-fg-primary text-sm focus:border-accent-glow focus:shadow-[0_0_0_3px_rgba(99,102,241,0.25)] focus:outline-none transition-all placeholder:text-fg-tertiary"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="p-3 bg-danger-bg border border-danger-border rounded-md">
              <p className="text-caption text-danger">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-fg-primary text-void rounded-md px-5 py-3 font-medium text-sm tracking-tight hover:bg-[#E5E5E7] transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-4"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
