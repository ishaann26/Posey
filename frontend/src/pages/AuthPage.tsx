import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Play, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import type { SportId } from '../types';

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [sport, setSport] = useState<SportId>('general_fitness');
  const [level, setLevel] = useState('Intermediate');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { login, register, enterDemoMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({
          email,
          password,
          name,
          age: age ? Number(age) : null,
          preferred_sport: sport,
          playing_level: level,
        });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Check if the backend server is running.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    navigate('/studio', { replace: true });
  };

  return (
    <div className="flex min-h-svh flex-col bg-[var(--bg)] bg-lab-grid text-ink">
      <header className="flex h-16 items-center justify-between px-5 md:px-8 border-b border-posey bg-[var(--bg)]/85 backdrop-blur-md">
        <Link to="/" aria-label="POSEY Home">
          <BrandLogo variant="horizontal" height={30} />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center p-5">
        <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl border border-posey-strong bg-[var(--surface)] shadow-xl md:grid-cols-[0.9fr_1.1fr]">
          {/* Brand side */}
          <div className="flex flex-col justify-between bg-[var(--surface-2)] p-8 border-b border-posey md:border-b-0 md:border-r">
            <div>
              <BrandLogo variant="full" height={116} />
              <h1 className="font-display mt-6 text-2xl font-bold text-ink">
                Your movement intelligence workspace.
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Save timestamped sessions, compare joint-angle trends, and export sports-science PDF reports securely.
              </p>
            </div>

            <div className="mt-8 space-y-3">
              <div className="rounded-2xl border border-[var(--blue-border)] bg-[var(--blue-soft)] p-4">
                <p className="font-display text-sm font-semibold text-ink">
                  Hackathon Judge / Quick Evaluation?
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Explore real webcam pose estimation and video analysis immediately without registering.
                </p>
                <button
                  type="button"
                  onClick={handleDemo}
                  className="btn-posey-blue mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  Enter Demo Mode
                </button>
              </div>
              <p className="flex items-center gap-2 text-[11px] text-ink-subtle">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--blue)] shrink-0" />
                Raw camera footage is processed locally and never uploaded.
              </p>
            </div>
          </div>

          {/* Auth Form */}
          <div className="p-8">
            <div className="flex rounded-xl border border-posey bg-[var(--bg)] p-1 text-sm">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(null); }}
                className={`flex-1 rounded-lg py-2 font-medium transition-colors cursor-pointer ${
                  mode === 'login' ? 'bg-[var(--primary-btn-bg)] text-[var(--primary-btn-fg)]' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(null); }}
                className={`flex-1 rounded-lg py-2 font-medium transition-colors cursor-pointer ${
                  mode === 'register' ? 'bg-[var(--primary-btn-bg)] text-[var(--primary-btn-fg)]' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1" htmlFor="auth-name">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    className="w-full rounded-xl border border-posey bg-[var(--bg)] px-3.5 py-2.5 text-sm text-ink focus:border-[var(--blue)] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1" htmlFor="auth-email">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="athlete@domain.com"
                  className="w-full rounded-xl border border-posey bg-[var(--bg)] px-3.5 py-2.5 text-sm text-ink focus:border-[var(--blue)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1" htmlFor="auth-password">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl border border-posey bg-[var(--bg)] px-3.5 py-2.5 text-sm text-ink focus:border-[var(--blue)] focus:outline-none"
                />
              </div>

              {mode === 'register' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-ink-muted mb-1" htmlFor="auth-age">
                      Age (optional)
                    </label>
                    <input
                      id="auth-age"
                      type="number"
                      min={5}
                      max={110}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full rounded-xl border border-posey bg-[var(--bg)] px-3 py-2 text-sm text-ink focus:border-[var(--blue)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink-muted mb-1" htmlFor="auth-sport">
                      Sport
                    </label>
                    <select
                      id="auth-sport"
                      value={sport}
                      onChange={(e) => setSport(e.target.value as SportId)}
                      className="w-full rounded-xl border border-posey bg-[var(--bg)] px-2.5 py-2 text-sm text-ink focus:border-[var(--blue)] focus:outline-none"
                    >
                      <option value="general_fitness">General Fitness</option>
                      <option value="cricket">Cricket</option>
                      <option value="volleyball">Volleyball</option>
                      <option value="athletics">Athletics</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink-muted mb-1" htmlFor="auth-level">
                      Level
                    </label>
                    <select
                      id="auth-level"
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                      className="w-full rounded-xl border border-posey bg-[var(--bg)] px-2.5 py-2 text-sm text-ink focus:border-[var(--blue)] focus:outline-none"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Competitive">Competitive</option>
                      <option value="Coach">Coach</option>
                    </select>
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3.5 py-2.5 text-xs text-[#DC2626]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="btn-posey-primary w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
