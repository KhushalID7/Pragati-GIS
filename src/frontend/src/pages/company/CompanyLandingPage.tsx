import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { DOMAIN_KEYS, DOMAIN_LABELS } from '../../lib/domains.ts';

export function CompanyLandingPage() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const cards = useMemo(() => DOMAIN_KEYS.map((domain) => ({
    key: domain,
    label: DOMAIN_LABELS[domain],
    subtitle: `${DOMAIN_LABELS[domain]} intelligence map`,
  })), []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-2.5 rounded-xl text-white font-black text-xl">PG</div>
            <div>
              <h1 className="text-xl font-bold text-white">Company Control Center</h1>
              <p className="text-xs text-slate-400">Choose a domain to enter domain-specific maps</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden md:block text-sm text-slate-400">{user?.email}</span>
            <button
              onClick={() => signOut()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-red-500/10 border border-slate-700 hover:border-red-500/30 text-slate-300 hover:text-red-400 transition-all"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-8">
        <nav className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs uppercase tracking-wider text-slate-500 mb-3">Domain navigation</p>
          <div className="flex flex-wrap gap-3">
            {cards.map((item) => (
              <button
                key={item.key}
                onClick={() => navigate(`/company/domain/${item.key}`)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-sm text-slate-300 hover:text-white hover:border-blue-500/60 hover:bg-blue-500/10 transition-all"
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>

        <section className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {cards.map((item) => (
            <button
              key={item.key}
              onClick={() => navigate(`/company/domain/${item.key}`)}
              className="text-left bg-slate-900/40 border border-slate-800 rounded-2xl p-6 hover:border-blue-500/40 hover:bg-slate-900/70 transition-all"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/30">
                  <BarChart3 className="w-5 h-5 text-blue-400" />
                </div>
                <h2 className="text-lg font-semibold text-white">{item.label}</h2>
              </div>
              <p className="text-sm text-slate-400">{item.subtitle}</p>
              <p className="text-xs text-slate-500 mt-3">Open domain map</p>
            </button>
          ))}
        </section>
      </main>
    </div>
  );
}
