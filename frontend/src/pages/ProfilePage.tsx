import React, { useEffect, useState } from 'react';
import { Camera, CheckCircle2, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { listUserSessions } from '../services/api';
import { SPORT_META, type SportId } from '../types';

export function ProfilePage() {
  const { user, isDemo, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [age, setAge] = useState(user?.age ? String(user.age) : '');
  const [sport, setSport] = useState<SportId>(user?.preferred_sport || 'general_fitness');
  const [level, setLevel] = useState(user?.playing_level || 'Intermediate');
  const [avatarData, setAvatarData] = useState<string | null>(user?.avatar_data || null);
  const [sessionCount, setSessionCount] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    listUserSessions(isDemo, false)
      .then((list) => setSessionCount(list.length))
      .catch(() => {});
  }, [isDemo]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_200_000) {
      setNotice('Please choose an image smaller than 1.2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAvatarData(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await updateProfile({
        name: name.trim(),
        age: age ? Number(age) : null,
        preferred_sport: sport,
        playing_level: level,
        avatar_data: avatarData,
      });
      setNotice('Profile updated successfully.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-enter max-w-3xl">
      <div>
        <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--blue)]">
          06 · Athlete Identity
        </p>
        <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-ink">
          Athlete Profile
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          POSEY collects only the minimum profile details needed to contextualize your reports.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-posey bg-[var(--surface)] p-6 md:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-center gap-5 pb-6 border-b border-posey">
          <div className="relative">
            {avatarData ? (
              <img
                src={avatarData}
                alt={name}
                className="h-20 w-20 rounded-2xl object-cover border border-posey-strong"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--blue)] font-display text-2xl font-bold text-white">
                {(name || 'P').slice(0, 1).toUpperCase()}
              </div>
            )}
            <label className="absolute -bottom-2 -right-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-posey bg-[var(--surface-elevated)] text-ink shadow-sm hover:border-[var(--blue)] hover:text-[var(--blue)]">
              <Camera className="h-3.5 w-3.5" />
              <input type="file" accept="image/*" onChange={handleAvatarChange} className="sr-only" />
            </label>
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">{user?.name}</h2>
            <p className="text-xs text-ink-muted">{user?.email}</p>
            <p className="mt-1 font-mono-tech text-[11px] text-[var(--blue)]">
              {sessionCount} saved {sessionCount === 1 ? 'session' : 'sessions'} · {SPORT_META[sport]?.name}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1" htmlFor="prof-name">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-posey bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm text-ink focus:border-[var(--blue)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1" htmlFor="prof-age">
              Age (optional)
            </label>
            <input
              id="prof-age"
              type="number"
              min={5}
              max={110}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full rounded-xl border border-posey bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm text-ink focus:border-[var(--blue)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1" htmlFor="prof-sport">
              Preferred Sport
            </label>
            <select
              id="prof-sport"
              value={sport}
              onChange={(e) => setSport(e.target.value as SportId)}
              className="w-full rounded-xl border border-posey bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm text-ink focus:border-[var(--blue)] focus:outline-none"
            >
              <option value="general_fitness">General Fitness</option>
              <option value="cricket">Cricket</option>
              <option value="volleyball">Volleyball</option>
              <option value="athletics">Athletics</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1" htmlFor="prof-level">
              Playing Level
            </label>
            <select
              id="prof-level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full rounded-xl border border-posey bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm text-ink focus:border-[var(--blue)] focus:outline-none"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Competitive">Competitive</option>
              <option value="Coach">Coach</option>
              <option value="Evaluation Mode">Evaluation Mode</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="btn-posey-blue inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving…' : 'Save Profile'}
          </button>
          {notice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--blue)]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {notice}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
