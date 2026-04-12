import { useState, useEffect, useRef } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.tsx';
import heroVideo from '../assets/video.mp4';

// ─── Utils ────────────────────────────────────────────────────────────────────
function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

function AnimatedCounter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const { ref, inView } = useInView(0.5);
  useEffect(() => {
    if (!inView) return;
    let n = 0;
    const step = value / 60;
    const timer = setInterval(() => {
      n = Math.min(n + step, value);
      setCount(Math.floor(n));
      if (n >= value) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [inView, value]);
  return <span ref={ref}>{count}{suffix}</span>;
}

function SectionReveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const { ref, inView } = useInView();
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? 'translateY(0)' : 'translateY(40px)',
        transition: `opacity 0.7s ease ${delay}s, transform 0.7s cubic-bezier(0.22,1,0.36,1) ${delay}s`,
      }}
    >
      {children}
    </div>
  );
}

// ─── Particle Background ──────────────────────────────────────────────────────
function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; };
    resize();
    window.addEventListener('resize', resize);
    const particles = Array.from({ length: 55 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 1.5 + 0.5,
      opacity: Math.random() * 0.5 + 0.2,
    }));
    let raf: number;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(74,222,128,${p.opacity})`;
        ctx.fill();
      });
      particles.forEach((a, i) => {
        particles.slice(i + 1).forEach(b => {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 120) {
            ctx.strokeStyle = `rgba(74,222,128,${0.12 * (1 - d / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        });
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

// ─── 1. Navbar ────────────────────────────────────────────────────────────────
function Navbar() {
  const { user, signOut } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  const links = ['Product', 'Use Cases', 'How It Works', 'Features', 'Contact'];

  return (
    <nav
      id="navbar"
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
        transition: 'all 0.4s ease',
        background: scrolled ? 'rgba(0,0,0,0.90)' : 'transparent',
        backdropFilter: scrolled ? 'blur(20px)' : 'none',
        borderBottom: scrolled ? '1px solid rgba(74,222,128,0.15)' : '1px solid transparent',
        boxShadow: scrolled ? '0 4px 30px rgba(0,0,0,0.5)' : 'none',
        animation: 'navSlideDown 0.6s ease-out both',
      }}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3" style={{ textDecoration: 'none' }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: '#4ade80',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 20px rgba(74,222,128,0.5)',
            transition: 'box-shadow 0.3s ease',
          }}>
            <span style={{ fontWeight: 900, color: '#000', fontSize: 18, lineHeight: 1 }}>P</span>
          </div>
          <span style={{ color: '#fff', fontWeight: 900, fontSize: 14, letterSpacing: '0.15em' }}>PRAGATI GIS</span>
        </Link>

        <div className="hidden lg:flex items-center" style={{ gap: 36 }}>
          {links.map(l => (
            <a
              key={l}
              href={`#${l.toLowerCase().replace(/\s+/g, '-')}`}
              style={{ color: '#9ca3af', fontSize: 13, fontWeight: 600, textDecoration: 'none', transition: 'color 0.2s ease', position: 'relative' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#4ade80')}
              onMouseLeave={e => (e.currentTarget.style.color = '#9ca3af')}
            >
              {l}
            </a>
          ))}
        </div>

        <div className="hidden lg:flex items-center" style={{ gap: 12 }}>
          {user ? (
            <button
              onClick={() => signOut()}
              style={{
                padding: '8px 20px', fontSize: 13, fontWeight: 700, color: '#4ade80',
                border: '1px solid rgba(74,222,128,0.5)', borderRadius: 10,
                background: 'transparent', cursor: 'pointer', transition: 'all 0.2s ease',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.1)'; (e.currentTarget as HTMLButtonElement).style.color = '#f87171'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = '#4ade80'; }}
            >
              Sign Out
            </button>
          ) : (
            <>
              <Link
                to="/auth"
                style={{
                  padding: '8px 20px', fontSize: 13, fontWeight: 700, color: '#4ade80',
                  border: '1px solid rgba(74,222,128,0.5)', borderRadius: 10,
                  textDecoration: 'none', transition: 'all 0.2s ease',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(74,222,128,0.1)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.background = 'transparent'; }}
              >
                Login
              </Link>
              <Link
                to="/auth"
                style={{
                  padding: '8px 20px', fontSize: 13, fontWeight: 700, color: '#000',
                  background: '#4ade80', borderRadius: 10,
                  textDecoration: 'none', transition: 'all 0.2s ease',
                  boxShadow: '0 0 20px rgba(74,222,128,0.4)',
                }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background = '#86efac'; el.style.boxShadow = '0 0 30px rgba(74,222,128,0.6)'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background = '#4ade80'; el.style.boxShadow = '0 0 20px rgba(74,222,128,0.4)'; }}
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          className="lg:hidden"
          onClick={() => setMobileOpen(x => !x)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 8, color: '#9ca3af' }}
          aria-label="Menu"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, width: 24 }}>
            <span style={{ display: 'block', height: 2, background: 'currentColor', borderRadius: 2, width: mobileOpen ? 24 : 24, transform: mobileOpen ? 'rotate(45deg) translate(5px,5px)' : 'none', transition: 'all 0.3s' }} />
            <span style={{ display: 'block', height: 2, background: 'currentColor', borderRadius: 2, width: mobileOpen ? 0 : 16, opacity: mobileOpen ? 0 : 1, transition: 'all 0.3s' }} />
            <span style={{ display: 'block', height: 2, background: 'currentColor', borderRadius: 2, width: mobileOpen ? 24 : 24, transform: mobileOpen ? 'rotate(-45deg) translate(5px,-5px)' : 'none', transition: 'all 0.3s' }} />
          </div>
        </button>
      </div>

      {/* Mobile menu */}
      <div
        style={{
          overflow: 'hidden', maxHeight: mobileOpen ? 400 : 0, transition: 'max-height 0.35s ease',
          background: 'rgba(0,0,0,0.95)', backdropFilter: 'blur(20px)',
          borderTop: '1px solid rgba(74,222,128,0.1)',
        }}
        className="lg:hidden"
      >
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {links.map(l => (
            <a key={l} href={`#${l.toLowerCase().replace(/\s+/g, '-')}`}
              style={{ color: '#9ca3af', fontSize: 14, fontWeight: 600, textDecoration: 'none', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}
              onClick={() => setMobileOpen(false)}
            >{l}</a>
          ))}
          <div style={{ display: 'flex', gap: 12, paddingTop: 8 }}>
            <Link to="/auth" style={{ flex: 1, textAlign: 'center', padding: '10px 0', color: '#4ade80', border: '1px solid rgba(74,222,128,0.4)', borderRadius: 10, fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>Login</Link>
            <Link to="/auth" style={{ flex: 1, textAlign: 'center', padding: '10px 0', color: '#000', background: '#4ade80', borderRadius: 10, fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>Get Started</Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

// ─── 2. Hero Section ──────────────────────────────────────────────────────────
function HeroSection() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setTimeout(() => setVisible(true), 100);
  }, []);

  return (
    <section
      id="hero"
      style={{
        position: 'relative', minHeight: '100vh', display: 'flex', alignItems: 'center',
        paddingTop: 96, paddingBottom: 64, overflow: 'hidden',
        background: 'linear-gradient(135deg, #000000 0%, #030f07 40%, #061209 100%)',
      }}
    >
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 80% 60% at 20% 30%, rgba(74,222,128,0.07) 0%, transparent 70%), radial-gradient(ellipse 60% 50% at 80% 70%, rgba(20,184,166,0.05) 0%, transparent 70%)' }} />
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.12, pointerEvents: 'none',
        backgroundImage: 'linear-gradient(rgba(74,222,128,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(74,222,128,0.5) 1px, transparent 1px)',
        backgroundSize: '60px 60px',
      }} />
      <ParticleCanvas />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 w-full" style={{ position: 'relative', zIndex: 10 }}>
        <div className="grid grid-cols-1 lg:grid-cols-2" style={{ gap: 56, alignItems: 'center' }}>
          <div>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px',
              borderRadius: 9999, border: '1px solid rgba(74,222,128,0.4)', background: 'rgba(74,222,128,0.08)',
              backdropFilter: 'blur(8px)', marginBottom: 32,
              opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(20px)',
              transition: 'all 0.5s ease 0.1s',
            }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#4ade80', animation: 'pulse 2s infinite' }} />
              <span style={{ color: '#4ade80', fontSize: 11, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase' }}>AI-Powered GeoSpatial Intelligence</span>
            </div>

            <h1 style={{
              fontSize: 'clamp(36px, 5vw, 68px)', fontWeight: 900, lineHeight: 1.06,
              letterSpacing: '-0.02em', marginBottom: 24,
              opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(30px)',
              transition: 'all 0.7s cubic-bezier(0.22,1,0.36,1) 0.15s',
              color: '#fff',
            }}>
              AI-Powered{' '}
              <span style={{ color: '#4ade80', textShadow: '0 0 40px rgba(74,222,128,0.4)' }}>GeoSpatial</span>{' '}
              Site Readiness Analyzer
            </h1>

            <p style={{
              color: '#9ca3af', fontSize: 17, lineHeight: 1.7, marginBottom: 40, maxWidth: 500,
              opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(20px)',
              transition: 'all 0.6s ease 0.25s',
            }}>
              Find the best locations for EV charging stations, retail stores, warehouses, telecom towers, and renewable energy projects — using live map intelligence and AI recommendations.
            </p>

            <div style={{
              display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 48,
              opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(20px)',
              transition: 'all 0.6s ease 0.35s',
            }}>
              <Link
                to="/auth"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  padding: '14px 32px', background: '#4ade80', color: '#000',
                  fontWeight: 700, fontSize: 15, borderRadius: 14, textDecoration: 'none',
                  boxShadow: '0 0 30px rgba(74,222,128,0.4)', transition: 'all 0.2s ease',
                }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background = '#86efac'; el.style.boxShadow = '0 0 50px rgba(74,222,128,0.6)'; el.style.transform = 'scale(1.03)'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background = '#4ade80'; el.style.boxShadow = '0 0 30px rgba(74,222,128,0.4)'; el.style.transform = 'scale(1)'; }}
              >
                Get Started →
              </Link>
              <button
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 12,
                  padding: '14px 32px', background: 'rgba(255,255,255,0.05)', color: '#fff',
                  fontWeight: 700, fontSize: 15, borderRadius: 14,
                  border: '1px solid rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)',
                  cursor: 'pointer', transition: 'all 0.2s ease',
                }}
                onMouseEnter={e => { const el = e.currentTarget; el.style.background = 'rgba(255,255,255,0.1)'; }}
                onMouseLeave={e => { const el = e.currentTarget; el.style.background = 'rgba(255,255,255,0.05)'; }}
              >
                <span style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4ade80', fontSize: 12 }}>▶</span>
                Watch Demo
              </button>
            </div>

            <div style={{
              display: 'flex', flexWrap: 'wrap', gap: 24,
              opacity: visible ? 1 : 0, transition: 'opacity 0.6s ease 0.5s',
            }}>
              {[{ label: 'Infrastructure Categories', value: '5+' }, { label: 'Analysis Radius', value: '15km' }, { label: 'AI Insights', value: '∞' }].map(s => (
                <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 3, height: 32, borderRadius: 2, background: '#4ade80', opacity: 0.6 }} />
                  <div>
                    <div style={{ color: '#4ade80', fontWeight: 900, fontSize: 20, lineHeight: 1.2 }}>{s.value}</div>
                    <div style={{ color: '#6b7280', fontSize: 11 }}>{s.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{
            position: 'relative',
            opacity: visible ? 1 : 0, transform: visible ? 'translateX(0)' : 'translateX(60px)',
            transition: 'all 0.9s cubic-bezier(0.22,1,0.36,1) 0.3s',
            width: '100%',
          }}>
            <div style={{ position: 'absolute', inset: -20, background: 'rgba(74,222,128,0.1)', filter: 'blur(60px)', borderRadius: '3rem', pointerEvents: 'none', zIndex: 0 }} />
            <div style={{
              position: 'relative', zIndex: 1, borderRadius: '2rem', overflow: 'hidden',
              border: '1px solid rgba(74,222,128,0.3)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 20px rgba(74,222,128,0.2)',
              background: 'rgba(3, 10, 5, 0.6)', backdropFilter: 'blur(12px)',
            }}>
              <video src={heroVideo} autoPlay muted loop playsInline
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, transparent 50%, rgba(0,0,0,0.2) 100%)', pointerEvents: 'none' }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── 3. Problem Section ───────────────────────────────────────────────────────
function ProblemSection() {
  const cards = [
    { icon: '⚡', title: 'Poor EV Charger Placement', desc: 'Stations installed in low-traffic zones see <20% utilization, wasting capital on infrastructure nobody uses.', hoverColor: 'rgba(234,179,8,0.08)' },
    { icon: '🏬', title: 'Bad Retail Visibility', desc: 'Opening stores without footfall analysis leads to 60% of new retail expansions failing within 2 years.', hoverColor: 'rgba(239,68,68,0.08)' },
    { icon: '📦', title: 'Inefficient Warehouse Logistics', desc: 'Wrong warehouse locations inflate last-mile delivery costs by up to 35%, eroding margins and competitiveness.', hoverColor: 'rgba(249,115,22,0.08)' },
  ];

  return (
    <section id="product" style={{ padding: '112px 24px', background: '#060e08' }}>
      <div className="max-w-7xl mx-auto px-6">
        <SectionReveal>
          <div style={{ textAlign: 'center', marginBottom: 64 }}>
            <div style={{ color: 'rgba(74,222,128,0.5)', fontSize: 11, fontFamily: 'monospace', letterSpacing: '0.2em', marginBottom: 16 }}>// 01 — THE PROBLEM</div>
            <h2 style={{ color: '#fff', fontSize: 'clamp(28px,4vw,48px)', fontWeight: 900, marginBottom: 16, lineHeight: 1.15 }}>
              Choosing the Wrong Location <span style={{ color: '#f87171' }}>Costs Money.</span>
            </h2>
            <p style={{ color: '#9ca3af', fontSize: 17, maxWidth: 520, margin: '0 auto', lineHeight: 1.7 }}>
              Poor site selection leads to operational inefficiencies, missed opportunities, and revenue loss.
            </p>
          </div>
        </SectionReveal>

        <div className="grid md:grid-cols-3" style={{ gap: 20, marginBottom: 56 }}>
          {cards.map((c, i) => (
            <SectionReveal key={c.title} delay={i * 0.08}>
              <div
                style={{
                  padding: 32, borderRadius: 20, border: '1px solid rgba(255,255,255,0.06)',
                  background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(10px)',
                  height: '100%', cursor: 'default', transition: 'all 0.25s ease',
                  position: 'relative', overflow: 'hidden',
                }}
                onMouseEnter={e => { const el = e.currentTarget; el.style.transform = 'translateY(-6px)'; el.style.border = '1px solid rgba(255,255,255,0.12)'; el.style.background = c.hoverColor; }}
                onMouseLeave={e => { const el = e.currentTarget; el.style.transform = 'translateY(0)'; el.style.border = '1px solid rgba(255,255,255,0.06)'; el.style.background = 'rgba(0,0,0,0.5)'; }}
              >
                <div style={{ fontSize: 40, marginBottom: 20 }}>{c.icon}</div>
                <h3 style={{ color: '#fff', fontWeight: 700, fontSize: 17, marginBottom: 12 }}>{c.title}</h3>
                <p style={{ color: '#9ca3af', fontSize: 14, lineHeight: 1.7 }}>{c.desc}</p>
              </div>
            </SectionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── 4. Use Cases ─────────────────────────────────────────────────────────────
function UseCasesSection() {
  const cases = [
    { icon: '⚡', title: 'EV Charging Stations', desc: 'Find high-demand locations with low charger saturation using traffic and demographic overlays.' },
    { icon: '🏬', title: 'Retail Expansion', desc: 'Identify high footfall areas for maximum business impact and competitor gap analysis.' },
    { icon: '📦', title: 'Warehouse & Cold Storage', desc: 'Optimize logistics routes with smart site analysis and supply chain proximity scoring.' },
    { icon: '📡', title: 'Telecom Towers', desc: 'Find coverage gaps and high-potential zones for maximum network density and ROI.' },
    { icon: '🌞', title: 'Renewable Energy', desc: 'Discover solar irradiance and wind-suitable locations with environmental scoring.' },
  ];

  return (
    <section id="use-cases" style={{ padding: '112px 24px', background: '#000' }}>
      <div className="max-w-7xl mx-auto px-6">
        <SectionReveal>
          <div style={{ textAlign: 'center', marginBottom: 64 }}>
            <div style={{ color: 'rgba(74,222,128,0.5)', fontSize: 11, fontFamily: 'monospace', letterSpacing: '0.2em', marginBottom: 16 }}>// 02 — USE CASES</div>
            <h2 style={{ color: '#fff', fontSize: 'clamp(28px,4vw,48px)', fontWeight: 900, marginBottom: 16, lineHeight: 1.15 }}>
              Built for Every <span style={{ color: '#4ade80' }}>Infrastructure Need</span>
            </h2>
            <p style={{ color: '#9ca3af', fontSize: 17, maxWidth: 540, margin: '0 auto', lineHeight: 1.7 }}>
              From EV stations to renewable energy — PRAGATI GIS powers smarter decisions across every vertical.
            </p>
          </div>
        </SectionReveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" style={{ gap: 16 }}>
          {cases.map((c, i) => (
            <SectionReveal key={c.title} delay={i * 0.07}>
              <div
                style={{
                  padding: 28, borderRadius: 20, height: '100%', cursor: 'default',
                  border: '1px solid rgba(255,255,255,0.06)',
                  background: 'linear-gradient(135deg, rgba(74,222,128,0.04) 0%, rgba(0,0,0,0.4) 100%)',
                  backdropFilter: 'blur(10px)', transition: 'all 0.25s ease',
                  position: 'relative', overflow: 'hidden',
                }}
                onMouseEnter={e => { const el = e.currentTarget; el.style.transform = 'translateY(-8px)'; el.style.border = '1px solid rgba(74,222,128,0.4)'; el.style.boxShadow = '0 0 40px rgba(74,222,128,0.12)'; }}
                onMouseLeave={e => { const el = e.currentTarget; el.style.transform = 'translateY(0)'; el.style.border = '1px solid rgba(255,255,255,0.06)'; el.style.boxShadow = 'none'; }}
              >
                <div style={{ fontSize: 38, marginBottom: 20, filter: 'drop-shadow(0 0 8px rgba(74,222,128,0.3))' }}>{c.icon}</div>
                <h3 style={{ color: '#fff', fontWeight: 700, fontSize: 14, marginBottom: 10, lineHeight: 1.3 }}>{c.title}</h3>
                <p style={{ color: '#6b7280', fontSize: 12, lineHeight: 1.7 }}>{c.desc}</p>
              </div>
            </SectionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── 5. How It Works ─────────────────────────────────────────────────────────
function HowItWorksSection() {
  const steps = [
    { num: '01', icon: '📍', title: 'Select Category & Location', desc: 'Choose your infrastructure category and drop a pin on the map or enter a city area.' },
    { num: '02', icon: '🔬', title: 'Analyze Infrastructure + Competitors', desc: 'Our AI engine scans 5+ data layers: demographics, transport, POI density, land use and environmental data.' },
    { num: '03', icon: '🧠', title: 'Get AI-Powered Recommendations', desc: 'Receive scored micro-zones with explainable AI reasoning, heatmaps and ranked location recommendations.' },
  ];

  return (
    <section id="how-it-works" style={{ padding: '112px 24px', background: '#030a05' }}>
      <div className="max-w-7xl mx-auto px-6">
        <SectionReveal>
          <div style={{ textAlign: 'center', marginBottom: 80 }}>
            <div style={{ color: 'rgba(74,222,128,0.5)', fontSize: 11, fontFamily: 'monospace', letterSpacing: '0.2em', marginBottom: 16 }}>// 03 — PROCESS</div>
            <h2 style={{ color: '#fff', fontSize: 'clamp(28px,4vw,48px)', fontWeight: 900, marginBottom: 16 }}>How It Works</h2>
            <p style={{ color: '#9ca3af', fontSize: 17, maxWidth: 520, margin: '0 auto', lineHeight: 1.7 }}>A simple 3-step process for smarter location decisions</p>
          </div>
        </SectionReveal>

        <div className="grid md:grid-cols-3" style={{ gap: 40, position: 'relative' }}>
          {steps.map((s, i) => (
            <SectionReveal key={s.num} delay={i * 0.12}>
              <div style={{ textAlign: 'center', padding: '0 24px' }}>
                <div style={{ position: 'relative', display: 'inline-flex', width: 112, height: 112, borderRadius: '50%', border: '2px solid rgba(74,222,128,0.4)', alignItems: 'center', justifyContent: 'center', marginBottom: 32, background: '#000', boxShadow: '0 0 30px rgba(74,222,128,0.12)' }}>
                  <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(74,222,128,0.04)', animation: 'pulse 2.5s ease-in-out infinite' }} />
                  <span style={{ fontSize: 40, position: 'relative', zIndex: 1 }}>{s.icon}</span>
                  <div style={{ position: 'absolute', top: -12, right: -12, width: 32, height: 32, borderRadius: '50%', background: '#4ade80', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontSize: 12, fontWeight: 900 }}>{s.num}</div>
                </div>
                <h3 style={{ color: '#fff', fontWeight: 700, fontSize: 18, marginBottom: 16, lineHeight: 1.3 }}>{s.title}</h3>
                <p style={{ color: '#9ca3af', fontSize: 14, lineHeight: 1.75 }}>{s.desc}</p>
              </div>
            </SectionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── 6. Features Section ──────────────────────────────────────────────────────
function FeaturesSection() {
  const features = [
    { icon: '🗺️', title: 'Live Location Analysis', desc: 'Heatmap scoring and micro-zone analysis with real-time infrastructure data.', tag: 'Core' },
    { icon: '🌍', title: 'Interactive Map View', desc: 'Infrastructure layers, competitor pins, traffic flow overlays on interactive map.', tag: 'Maps' },
    { icon: '💡', title: 'Smart Recommendations', desc: 'AI-ranked best zones with explainable reasoning and business case summaries.', tag: 'AI' },
    { icon: '🤖', title: 'AI Chat Assistant', desc: 'Ask anything about a region — get instant data-backed answers from our AI advisor.', tag: 'Chat' },
    { icon: '📊', title: 'Export & Reports', desc: 'Download analysis as high-quality PDFs, screenshots and shareable summary links.', tag: 'Reports' },
  ];

  return (
    <section id="features" style={{ padding: '112px 24px', background: '#000' }}>
      <div className="max-w-7xl mx-auto px-6">
        <SectionReveal>
          <div style={{ textAlign: 'center', marginBottom: 64 }}>
            <div style={{ color: 'rgba(74,222,128,0.5)', fontSize: 11, fontFamily: 'monospace', letterSpacing: '0.2em', marginBottom: 16 }}>// 04 — FEATURES</div>
            <h2 style={{ color: '#fff', fontSize: 'clamp(28px,4vw,48px)', fontWeight: 900, marginBottom: 16, lineHeight: 1.15 }}>
              Powerful Features for <span style={{ color: '#4ade80' }}>Smarter Decisions</span>
            </h2>
            <p style={{ color: '#9ca3af', fontSize: 17, maxWidth: 540, margin: '0 auto', lineHeight: 1.7 }}>
              Everything you need to make data-driven location decisions at enterprise scale.
            </p>
          </div>
        </SectionReveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-3" style={{ gap: 20 }}>
          {features.map((f, i) => (
            <SectionReveal key={f.title} delay={i * 0.07}>
              <div
                style={{
                  padding: 32, borderRadius: 20, height: '100%', overflow: 'hidden', cursor: 'default',
                  border: '1px solid rgba(255,255,255,0.06)',
                  background: 'linear-gradient(135deg, rgba(10,20,12,0.8) 0%, rgba(0,0,0,0.6) 100%)',
                  backdropFilter: 'blur(12px)', transition: 'all 0.25s ease',
                  position: 'relative',
                }}
                onMouseEnter={e => { const el = e.currentTarget; el.style.transform = 'translateY(-6px)'; el.style.border = '1px solid rgba(74,222,128,0.3)'; el.style.boxShadow = '0 0 30px rgba(74,222,128,0.08)'; }}
                onMouseLeave={e => { const el = e.currentTarget; el.style.transform = 'translateY(0)'; el.style.border = '1px solid rgba(255,255,255,0.06)'; el.style.boxShadow = 'none'; }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                  <span style={{ fontSize: 32 }}>{f.icon}</span>
                  <span style={{ fontSize: 10, fontFamily: 'monospace', fontWeight: 700, color: 'rgba(74,222,128,0.7)', border: '1px solid rgba(74,222,128,0.2)', padding: '4px 10px', borderRadius: 9999 }}>{f.tag}</span>
                </div>
                <h3 style={{ color: '#fff', fontWeight: 700, fontSize: 17, marginBottom: 12, lineHeight: 1.3 }}>{f.title}</h3>
                <p style={{ color: '#6b7280', fontSize: 14, lineHeight: 1.7 }}>{f.desc}</p>
              </div>
            </SectionReveal>
          ))}

          <SectionReveal delay={0.35}>
            <div style={{
              padding: 32, borderRadius: 20, height: '100%', cursor: 'default',
              border: '1px solid rgba(74,222,128,0.2)',
              background: 'linear-gradient(135deg, rgba(74,222,128,0.07) 0%, rgba(0,0,0,0.5) 100%)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
              transition: 'all 0.25s ease',
            }}
              onMouseEnter={e => { const el = e.currentTarget; el.style.transform = 'translateY(-6px)'; el.style.border = '1px solid rgba(74,222,128,0.4)'; }}
              onMouseLeave={e => { const el = e.currentTarget; el.style.transform = 'translateY(0)'; el.style.border = '1px solid rgba(74,222,128,0.2)'; }}
            >
              <div style={{ fontSize: 48, marginBottom: 16 }}>🚀</div>
              <h3 style={{ color: '#fff', fontWeight: 700, fontSize: 17, marginBottom: 12 }}>Ready to Explore?</h3>
              <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 24, lineHeight: 1.65 }}>Start analyzing locations with AI intelligence in under 60 seconds.</p>
              <Link to="/auth" style={{
                padding: '12px 24px', background: '#4ade80', color: '#000',
                fontWeight: 700, fontSize: 14, borderRadius: 12, textDecoration: 'none',
                boxShadow: '0 0 20px rgba(74,222,128,0.3)', transition: 'all 0.2s ease',
              }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background = '#86efac'; el.style.boxShadow = '0 0 30px rgba(74,222,128,0.5)'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background = '#4ade80'; el.style.boxShadow = '0 0 20px rgba(74,222,128,0.3)'; }}
              >
                Start Free Trial →
              </Link>
            </div>
          </SectionReveal>
        </div>
      </div>
    </section>
  );
}

// ─── 7. Why Choose Us ─────────────────────────────────────────────────────────
function WhyChooseSection() {
  const benefits = [
    { icon: '🧠', title: 'AI-Driven Recommendations', desc: 'Machine learning models trained on geospatial datasets to surface the best opportunities.' },
    { icon: '📡', title: 'Live Infrastructure Data', desc: 'Real-time data from road networks, POIs, demographics and environmental layers.' },
    { icon: '🎯', title: 'Category-Specific Insights', desc: 'Each industry vertical has unique scoring weights tailored for that use case.' },
    { icon: '⚡', title: 'Faster Decisions', desc: 'What used to take weeks of research happens in under 3 seconds with AI.' },
    { icon: '🛡️', title: 'Reduced Business Risk', desc: 'Data-backed decisions reduce site failure risk by up to 70% versus instinct-based choices.' },
  ];

  return (
    <section id="why-us" style={{ padding: '112px 24px', background: '#000' }}>
      <div className="max-w-7xl mx-auto px-6">
        <SectionReveal>
          <div style={{ textAlign: 'center', marginBottom: 64 }}>
            <div style={{ color: 'rgba(74,222,128,0.5)', fontSize: 11, fontFamily: 'monospace', letterSpacing: '0.2em', marginBottom: 16 }}>// 05 — WHY PRAGATI GIS</div>
            <h2 style={{ color: '#fff', fontSize: 'clamp(28px,4vw,48px)', fontWeight: 900, marginBottom: 16, lineHeight: 1.15 }}>
              Why Choose <span style={{ color: '#4ade80' }}>PRAGATI GIS?</span>
            </h2>
          </div>
        </SectionReveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-3" style={{ gap: 20 }}>
          {benefits.map((b, i) => (
            <SectionReveal key={b.title} delay={i * 0.07}>
              <div style={{
                padding: 32, borderRadius: 20, height: '100%',
                border: '1px solid rgba(255,255,255,0.05)',
                background: 'linear-gradient(135deg, rgba(255,255,255,0.02) 0%, rgba(0,0,0,0.4) 100%)',
                backdropFilter: 'blur(10px)', transition: 'all 0.25s ease', cursor: 'default',
                position: 'relative',
              }}
                onMouseEnter={e => { const el = e.currentTarget; el.style.transform = 'translateY(-5px)'; el.style.border = '1px solid rgba(74,222,128,0.2)'; }}
                onMouseLeave={e => { const el = e.currentTarget; el.style.transform = 'translateY(0)'; el.style.border = '1px solid rgba(255,255,255,0.05)'; }}
              >
                <div style={{ fontSize: 32, marginBottom: 20 }}>{b.icon}</div>
                <h3 style={{ color: '#fff', fontWeight: 700, fontSize: 16, marginBottom: 10 }}>{b.title}</h3>
                <p style={{ color: '#6b7280', fontSize: 14, lineHeight: 1.7 }}>{b.desc}</p>
              </div>
            </SectionReveal>
          ))}

          <SectionReveal delay={0.35}>
            <div style={{ padding: 32, borderRadius: 20, border: '1px solid rgba(74,222,128,0.2)', background: 'linear-gradient(135deg, rgba(74,222,128,0.06) 0%, rgba(0,0,0,0.4) 100%)', display: 'flex', flexDirection: 'column', gap: 24, justifyContent: 'center', minHeight: 180 }}>
              {[{ value: 70, suffix: '%', label: 'Risk Reduction' }, { value: 3, suffix: 's', label: 'Analysis Time' }, { value: 5, suffix: '+', label: 'Data Layers' }].map(s => (
                <div key={s.label} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 40, fontWeight: 900, color: '#4ade80', textShadow: '0 0 20px rgba(74,222,128,0.4)' }}>
                    <AnimatedCounter value={s.value} suffix={s.suffix} />
                  </div>
                  <div style={{ color: '#6b7280', fontSize: 12, marginTop: 4 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </SectionReveal>
        </div>
      </div>
    </section>
  );
}

// ─── 8. Final CTA ────────────────────────────────────────────────────────────
function FinalCTASection() {
  return (
    <section id="contact" style={{ padding: '112px 24px', background: '#000', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
        <div style={{ width: 800, height: 400, borderRadius: '50%', background: 'rgba(74,222,128,0.08)', filter: 'blur(120px)' }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, opacity: 0.08, backgroundImage: 'linear-gradient(rgba(74,222,128,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(74,222,128,0.5) 1px, transparent 1px)', backgroundSize: '60px 60px', pointerEvents: 'none' }} />

      <div style={{ maxWidth: 720, margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
        <SectionReveal>
          <div style={{ color: 'rgba(74,222,128,0.5)', fontSize: 11, fontFamily: 'monospace', letterSpacing: '0.2em', marginBottom: 24 }}>// GET STARTED TODAY</div>
          <h2 style={{ color: '#fff', fontSize: 'clamp(32px,5vw,60px)', fontWeight: 900, marginBottom: 24, lineHeight: 1.1 }}>
            Start Finding <span style={{ color: '#4ade80', textShadow: '0 0 40px rgba(74,222,128,0.4)' }}>Better Locations</span> Today
          </h2>
          <p style={{ color: '#9ca3af', fontSize: 18, marginBottom: 48, lineHeight: 1.7 }}>
            Make smarter, faster infrastructure decisions with AI-powered geospatial intelligence.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 20 }}>
            <Link to="/auth" style={{
              padding: '18px 40px', background: '#4ade80', color: '#000', fontWeight: 700, fontSize: 17,
              borderRadius: 18, textDecoration: 'none',
              boxShadow: '0 0 50px rgba(74,222,128,0.4)', transition: 'all 0.2s ease',
            }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background = '#86efac'; el.style.boxShadow = '0 0 70px rgba(74,222,128,0.6)'; el.style.transform = 'scale(1.03)'; }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background = '#4ade80'; el.style.boxShadow = '0 0 50px rgba(74,222,128,0.4)'; el.style.transform = 'scale(1)'; }}
            >
              Get Started Now →
            </Link>
            <button style={{
              padding: '18px 40px', border: '1px solid rgba(255,255,255,0.15)', color: '#fff',
              fontWeight: 700, fontSize: 17, borderRadius: 18, cursor: 'pointer',
              background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(8px)', transition: 'all 0.2s ease',
            }}
              onMouseEnter={e => { const el = e.currentTarget; el.style.background = 'rgba(255,255,255,0.08)'; el.style.border = '1px solid rgba(255,255,255,0.25)'; }}
              onMouseLeave={e => { const el = e.currentTarget; el.style.background = 'rgba(255,255,255,0.04)'; el.style.border = '1px solid rgba(255,255,255,0.15)'; }}
            >
              📅 Book Demo
            </button>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}

// ─── 9. Footer ───────────────────────────────────────────────────────────────
function Footer() {
  const footerLinks = {
    Product: ['Features', 'Use Cases', 'How It Works', 'Pricing'],
    Company: ['About', 'Contact', 'Blog', 'Careers'],
    Legal: ['Privacy Policy', 'Terms of Service', 'Cookie Policy'],
  };

  return (
    <footer style={{ borderTop: '1px solid rgba(255,255,255,0.05)', padding: '64px 24px 32px', background: '#000' }}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-2 lg:grid-cols-4" style={{ gap: 40, marginBottom: 48 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: '#4ade80', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 12px rgba(74,222,128,0.4)' }}>
                <span style={{ fontWeight: 900, color: '#000', fontSize: 14 }}>P</span>
              </div>
              <span style={{ color: '#fff', fontWeight: 900, letterSpacing: '0.15em', fontSize: 13 }}>PRAGATI GIS</span>
            </div>
            <p style={{ color: '#6b7280', fontSize: 13, lineHeight: 1.7, maxWidth: 220 }}>
              AI-Powered GeoSpatial Site Readiness Analyzer for smarter infrastructure decisions.
            </p>
          </div>

          {Object.entries(footerLinks).map(([section, links]) => (
            <div key={section}>
              <div style={{ color: '#d1d5db', fontWeight: 700, fontSize: 13, marginBottom: 16 }}>{section}</div>
              {links.map(l => (
                <a key={l} href="#" style={{ display: 'block', color: '#6b7280', fontSize: 13, padding: '6px 0', textDecoration: 'none', transition: 'color 0.2s' }}
                  onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.color = '#4ade80')}
                  onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.color = '#6b7280')}
                >{l}</a>
              ))}
            </div>
          ))}
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 24, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <p style={{ color: '#374151', fontSize: 12, fontFamily: 'monospace' }}>© 2026 PRAGATI GIS · GEOSPATIAL ANALYSIS UNIT · BUILT FOR INDIA.</p>
          <div style={{ display: 'flex', gap: 20 }}>
            {['Twitter', 'LinkedIn', 'GitHub'].map(s => (
              <a key={s} href="#" style={{ color: '#374151', fontSize: 12, textDecoration: 'none', transition: 'color 0.2s' }}
                onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.color = '#4ade80')}
                onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.color = '#374151')}
              >{s}</a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────────────
export function LandingPage() {
  const { user, role } = useAuth();

  // If already logged in, redirect to respective dashboard
  if (user) {
    if (role === 'company') {
      return <Navigate to="/company/home" replace />;
    }
    if (role === 'user') {
      return <Navigate to="/user/home" replace />;
    }
  }

  return (
    <div style={{ background: '#000', color: '#fff', fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif", WebkitFontSmoothing: 'antialiased' }}>
      <Navbar />
      <HeroSection />
      <ProblemSection />
      <UseCasesSection />
      <HowItWorksSection />
      <FeaturesSection />
      <WhyChooseSection />
      <FinalCTASection />
      <Footer />
    </div>
  );
}
