import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  Cpu,
  FileBarChart2,
  Lock,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { HeroPoseDemo } from '../components/HeroPoseDemo';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { enterDemoMode, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleTryDemo = () => {
    enterDemoMode();
    navigate('/studio');
  };

  return (
    <div className="min-h-svh bg-[var(--bg)] text-ink">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-posey bg-[var(--bg)]/88 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 md:px-8">
          <Link to="/" className="shrink-0" aria-label="POSEY Home">
            <BrandLogo variant="horizontal" height={32} />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-muted" aria-label="Main navigation">
            <a href="#problem" className="nav-link-hover hover:text-ink">Product</a>
            <a href="#features" className="nav-link-hover hover:text-ink">Features</a>
            <a href="#technology" className="nav-link-hover hover:text-ink">Technology</a>
            <a href="#sports" className="nav-link-hover hover:text-ink">Sports</a>
            <a href="#about" className="nav-link-hover hover:text-ink">About</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              to={isAuthenticated ? '/dashboard' : '/auth'}
              className="btn-posey-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold md:text-sm"
            >
              {isAuthenticated ? 'Open Workspace' : 'Get Started'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-lab-grid">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-5 py-16 md:px-8 md:py-22 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
          <div className="space-y-7 animate-enter">
            <div className="inline-flex items-center gap-2 rounded-full border border-posey bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-ink-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--blue)]" />
              Your Body. Your Movement. Your Intelligence.
            </div>

            <h1 className="font-display text-[clamp(2.8rem,6.4vw,5.25rem)] font-bold leading-[0.98] tracking-[-0.035em] text-ink">
              Understand
              <br />
              Every{' '}
              <span className="font-serif-accent italic font-normal text-[var(--blue)]">
                Move.
              </span>
            </h1>

            <p className="max-w-[54ch] text-base leading-relaxed text-ink-muted md:text-lg">
              Your camera is all you need to explore the science behind your movement. Analyse posture, track body mechanics and discover meaningful performance insights with AI.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleTryDemo}
                className="btn-posey-primary inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold cursor-pointer"
              >
                <Camera className="h-4 w-4" />
                START ANALYSING
              </button>
              <a
                href="#technology"
                className="btn-posey-outline inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold"
              >
                EXPLORE THE TECHNOLOGY
              </a>
            </div>

            {/* Quiet factual proof row */}
            <div className="grid grid-cols-3 gap-5 border-t border-posey pt-6 max-w-lg">
              <div>
                <p className="font-mono-tech text-2xl font-bold text-ink">33</p>
                <p className="mt-0.5 text-xs text-ink-subtle">Body landmarks tracked live</p>
              </div>
              <div>
                <p className="font-mono-tech text-2xl font-bold text-ink">11</p>
                <p className="mt-0.5 text-xs text-ink-subtle">Real-time joint angles</p>
              </div>
              <div>
                <p className="font-mono-tech text-2xl font-bold text-[var(--blue)]">0%</p>
                <p className="mt-0.5 text-xs text-ink-subtle">Raw video uploaded</p>
              </div>
            </div>
          </div>

          <div className="animate-enter">
            <HeroPoseDemo />
          </div>
        </div>
      </section>

      {/* SECTION A & B: PROBLEM -> SOLUTION */}
      <section id="problem" className="border-t border-posey bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* The Problem */}
            <article className="viewfinder-card rounded-3xl border border-posey bg-[var(--surface-elevated)] p-7 md:p-9">
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-ink-subtle">
                01 · The Problem
              </p>
              <h2 className="font-display mt-3 text-2xl font-bold text-ink md:text-3xl">
                Biomechanics labs stay locked behind high cost and specialists.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-muted md:text-base max-w-[52ch]">
                Emerging athletes, school teams, and independent coaches rarely have access to optical motion-capture rooms, force plates, or full-time biomechanists. Most feedback still relies on guesswork and paused phone videos.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-ink-muted">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-ink-subtle shrink-0" />
                  Specialised markers and lab equipment cost lakhs to install.
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-ink-subtle shrink-0" />
                  Subjective visual checks miss subtle left-right differences.
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-ink-subtle shrink-0" />
                  No structured history to compare progress across training weeks.
                </li>
              </ul>
            </article>

            {/* The Solution */}
            <article className="viewfinder-card rounded-3xl border border-[var(--blue-border)] bg-[var(--bg)] p-7 md:p-9">
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--blue)]">
                02 · The Solution
              </p>
              <h2 className="font-display mt-3 text-2xl font-bold text-ink md:text-3xl">
                Preliminary movement intelligence from any ordinary laptop camera.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-muted md:text-base max-w-[52ch]">
                POSEY brings real-time pose estimation directly into the browser. Open a camera, stand in frame, observe your skeleton and live joint angles, and export clear, honest sports-science reports—privately, on your own device.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-ink-muted">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-[var(--blue)] shrink-0" />
                  Zero wearable sensors or dedicated hardware needed.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-[var(--blue)] shrink-0" />
                  Real mathematical vector angles with confidence transparency.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-[var(--blue)] shrink-0" />
                  Honest 2D limitations—no fabricated diagnoses or fake scores.
                </li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* SECTION C: HOW IT WORKS */}
      <section className="border-t border-posey bg-[var(--bg)]">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <div className="max-w-2xl">
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--blue)]">
              How It Works
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-ink md:text-4xl">
              From webcam lens to structured report in four steps.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: '01', title: 'Open your camera', desc: 'Grant browser permission for your laptop webcam or load a prerecorded clip to test.' },
              { step: '02', title: 'Detect your body', desc: 'MediaPipe Pose Landmarker maps up to 33 anatomical points in real time on-device.' },
              { step: '03', title: 'Observe live metrics', desc: 'Track aspect-ratio-corrected joint angles, alignment guides, and confidence per limb.' },
              { step: '04', title: 'Analyse & track', desc: 'Record sessions, inspect Recharts progression, compare runs, and export PDF reports.' },
            ].map((item) => (
              <div
                key={item.step}
                className="viewfinder-card rounded-2xl border border-posey bg-[var(--surface)] p-6"
              >
                <span className="font-mono-tech text-xs font-semibold text-[var(--blue)]">
                  STEP {item.step}
                </span>
                <h3 className="font-display mt-3 text-lg font-semibold text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION D: CORE FEATURES */}
      <section id="features" className="border-t border-posey bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--blue)]">
                Core Capabilities
              </p>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-ink md:text-4xl">
                Built like an instrument, not a novelty app.
              </h2>
            </div>
            <button
              type="button"
              onClick={handleTryDemo}
              className="btn-posey-outline inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium self-start cursor-pointer"
            >
              Launch Live Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Camera, title: 'Real-time Pose Estimation', desc: 'Browser-native MediaPipe Tasks Vision tracks head, shoulders, elbows, wrists, hips, knees, ankles, heels, and feet.' },
              { icon: Zap, title: 'Live Joint-Angle Engine', desc: 'Calculates 11 joint angles using 3-point vector geometry with NaN guards, confidence filtering, and mirror correction.' },
              { icon: ScanLine, title: 'Posture Analysis', desc: 'Checks shoulder tilt, head positioning, hip alignment, knee symmetry, and torso verticality with cautious wording.' },
              { icon: Activity, title: 'Movement Tracking', desc: 'Start, pause, resume, and stop timestamped recordings with EMA signal smoothing alongside raw readings.' },
              { icon: BarChart3, title: 'Performance Analytics', desc: 'Interactive Recharts angle progression plots, range of motion, standard deviation, and left-right comparisons.' },
              { icon: FileBarChart2, title: 'Session Reports & PDF', desc: 'Generates clean, sports-science-grade PDF documents with explicit data quality notes and side-by-side comparison.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="viewfinder-card rounded-2xl border border-posey bg-[var(--surface-elevated)] p-6"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-posey bg-[var(--blue-soft)] text-[var(--blue)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display mt-4 text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION E: SPORTS APPLICATIONS */}
      <section id="sports" className="border-t border-posey bg-[var(--bg)]">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <div className="max-w-2xl">
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--blue)]">
              Sports Applications
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-ink md:text-4xl">
              Grounded in general posture. Ready for sport contexts.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { name: 'Cricket', focus: 'Bowling posture, shoulder line, elbow angle cues, hip & knee movement observations.', badge: '2D CUES' },
              { name: 'Volleyball', focus: 'Jump preparation depth, knee flexion symmetry, arm elevation, landing posture.', badge: '2D CUES' },
              { name: 'Athletics', focus: 'Running posture, knee flexion range, arm swing coordination, basic symmetry.', badge: '2D CUES' },
              { name: 'General Fitness', focus: 'Standing alignment, joint-angle monitoring, bilateral symmetry, movement logs.', badge: 'FULL 2D' },
            ].map((s) => (
              <div
                key={s.name}
                className="viewfinder-card flex flex-col justify-between rounded-2xl border border-posey bg-[var(--surface)] p-6"
              >
                <div>
                  <span className="font-mono-tech inline-block rounded-full border border-[var(--blue-border)] bg-[var(--blue-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--blue)]">
                    {s.badge}
                  </span>
                  <h3 className="font-display mt-4 text-xl font-bold text-ink">{s.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{s.focus}</p>
                </div>
                <button
                  type="button"
                  onClick={handleTryDemo}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--blue)] hover:underline cursor-pointer"
                >
                  Try context <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION F: TECHNOLOGY */}
      <section id="technology" className="border-t border-posey bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--blue)]">
                Technology Stack
              </p>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-ink md:text-4xl">
                Transparent computer vision & honest engineering.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-muted md:text-base max-w-[50ch]">
                Every number displayed by POSEY traces directly back to a live frame landmark and a readable geometric formula. Raw webcam streams never leave your browser.
              </p>
              <div className="mt-6 flex items-center gap-2 text-xs font-medium text-ink">
                <ShieldCheck className="h-4 w-4 text-[var(--blue)]" />
                Client-side WebGL/WASM inference · FastAPI + SQLite session storage
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { icon: Cpu, title: 'Computer Vision & MediaPipe', desc: 'Tasks Vision PoseLandmarker with automatic GPU-to-CPU delegate fallback.' },
                { icon: ScanLine, title: 'Pose Estimation (33 pts)', desc: 'Confidence-gated landmarks filtered against occlusion and low-light jitter.' },
                { icon: Sparkles, title: 'Rule-Based AI Feedback', desc: 'Transparent measurement-first insights—strictly separating facts from cues.' },
                { icon: Lock, title: 'Privacy by Architecture', desc: 'Explicit permission prompts, live camera indicator, automatic unmount track stop.' },
              ].map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="viewfinder-card rounded-2xl border border-posey bg-[var(--surface-elevated)] p-5"
                >
                  <Icon className="h-5 w-5 text-[var(--blue)]" />
                  <h3 className="font-display mt-3 text-base font-semibold text-ink">{title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION G: FINAL CTA */}
      <section id="about" className="border-t border-posey bg-[var(--bg)]">
        <div className="mx-auto max-w-5xl px-5 py-24 text-center md:px-8">
          <div className="flex justify-center mb-6">
            <BrandLogo variant="full" height={112} />
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-ink md:text-5xl">
            Your movement has a story.
            <br />
            <span className="font-serif-accent italic font-normal text-[var(--blue)]">
              Let&apos;s understand it.
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm text-ink-muted md:text-base">
            Explore POSEY instantly in Hackathon Demo Mode with your live camera or an uploaded video—no account required.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleTryDemo}
              className="btn-posey-blue inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold cursor-pointer"
            >
              <Camera className="h-4 w-4" />
              Open Live Demo Mode
            </button>
            <Link
              to="/auth"
              className="btn-posey-outline inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold"
            >
              Create Athlete Account
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-posey bg-[var(--surface)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between md:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo variant="horizontal" height={28} />
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-ink-muted">
            <a href="#problem" className="hover:text-ink">About</a>
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#technology" className="hover:text-ink">Privacy</a>
            <Link to="/auth" className="hover:text-ink">Contact / Sign In</Link>
          </div>
          <p className="text-xs text-ink-subtle">
            © {new Date().getFullYear()} POSEY · AI Sports Biomechanics Platform
          </p>
        </div>
      </footer>
    </div>
  );
}
