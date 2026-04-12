import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BarChart3, 
  LogOut, 
  MapPin, 
  Truck, 
  Zap, 
  Radio, 
  Sun, 
  Shield, 
  ArrowRight,
  TrendingUp,
  Globe,
  Activity,
  History
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { DOMAIN_KEYS, DOMAIN_LABELS, type DomainKey } from '../../lib/domains';

export function CompanyLandingPage() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const getDomainIcon = (domain: DomainKey) => {
    switch (domain) {
      case 'retail': return <MapPin className="w-6 h-6" />;
      case 'warehouse': return <Truck className="w-6 h-6" />;
      case 'ev': return <Zap className="w-6 h-6" />;
      case 'telecom': return <Radio className="w-6 h-6" />;
      case 'renewable': return <Sun className="w-6 h-6" />;
      default: return <BarChart3 className="w-6 h-6" />;
    }
  };

  const cards = useMemo(() => DOMAIN_KEYS.map((domain) => ({
    key: domain,
    label: DOMAIN_LABELS[domain],
    subtitle: `${DOMAIN_LABELS[domain]} Enterprise Workspace`,
    description: `Deep spatial intelligence and site readiness scoring for the ${domain} sector.`,
    href: `/company/domain/${domain}`,
    icon: getDomainIcon(domain),
    stats: Math.floor(Math.random() * 500) + 100 // Mock data for premium feel
  })), []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-green-500/30 overflow-x-hidden">
      {/* Dynamic Background Decorations */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-green-500/5 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-500/5 blur-[120px] rounded-full" />
      </div>

      <header className="border-b border-white/5 bg-slate-900/40 backdrop-blur-2xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-gradient-to-br from-green-400 to-emerald-600 p-2.5 rounded-xl text-black font-black text-xl shadow-lg shadow-green-500/20">
              PG
            </div>
            <div>
              <h1 className="text-xl font-black text-white tracking-tight uppercase">Control Center</h1>
              <p className="text-[10px] font-black text-green-500/60 uppercase tracking-[0.2em] mt-0.5">Enterprise Strategy Hub</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-[10px] uppercase font-black tracking-widest text-slate-500 leading-none">Strategy Lead</span>
              <span className="text-sm font-bold text-green-400 mt-1">{user?.email}</span>
            </div>
            
            <button
              onClick={() => navigate('/company/past-searches')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-white/5 hover:bg-green-500/10 border border-white/5 hover:border-green-500/30 text-slate-300 hover:text-green-400 transition-all font-black text-[10px] uppercase tracking-widest shadow-xl group"
            >
              <History size={14} className="group-hover:rotate-[-20deg] transition-transform" />
              Past Searches
            </button>

            <button
              onClick={() => signOut()}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-white/5 hover:bg-red-500/10 border border-white/5 hover:border-red-500/30 text-slate-300 hover:text-red-400 transition-all font-black text-[10px] uppercase tracking-widest shadow-xl"
            >
              <LogOut className="w-3.5 h-3.5" />
              Terminate Session
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 md:p-12 space-y-16 relative z-10">
        
        {/* Hero Section */}
        <section className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-[10px] font-black text-green-400 uppercase tracking-widest">
            <Activity className="w-3 h-3" />
            Platform v4.2 Deployment Active
          </div>
          <h2 className="text-5xl md:text-7xl font-black text-white tracking-tighter leading-none uppercase">
            Map Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-500">Dominance.</span>
          </h2>
          <p className="text-lg text-slate-400 leading-relaxed font-medium max-w-2xl">
            Access secure sector-specific workspaces to evaluate site readiness, competitive density, and AI-driven growth forecasting.
          </p>
        </section>

        {/* Domain Selection Grid */}
        <section className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map((item, idx) => (
            <button
              key={item.key}
              onClick={() => navigate(item.href)}
              className="text-left bg-black/40 border border-white/5 rounded-[2.5rem] p-8 hover:border-green-500/30 hover:bg-black/60 transition-all group relative overflow-hidden shadow-2xl animate-nav-slide"
              style={{ animationDelay: `${idx * 50}ms` }}
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/5 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
              
              <div className="flex items-center justify-between mb-8 relative z-10">
                <div className="p-4 rounded-3xl bg-green-500/10 border border-green-500/20 text-green-400 group-hover:scale-110 group-hover:bg-green-500 group-hover:text-black transition-all">
                  {item.icon}
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Live Nodes</p>
                  <p className="text-lg font-black text-slate-300">{item.stats}</p>
                </div>
              </div>

              <div className="space-y-3 relative z-10">
                <h3 className="text-2xl font-black text-white uppercase tracking-tight">{item.label}</h3>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-8 flex items-center gap-2 text-green-400 font-black uppercase tracking-[0.2em] text-[10px] relative z-10 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                Initialize Workspace <ArrowRight className="w-3 h-3" />
              </div>
            </button>
          ))}
        </section>

        {/* Roadmap Preview */}
        <div className="text-center pt-16 border-t border-white/5 space-y-10">
          <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">Ecosystem Strategy Metrics</h3>
          <div className="flex flex-wrap justify-center gap-4">
             {['Enterprise SSO', 'Custom Geo-Fencing', 'ML Expansion', 'PDF Insights', 'API Connect'].map(tag => (
               <span key={tag} className="px-6 py-3 bg-black/40 border border-white/5 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-400 shadow-xl transition-all hover:border-green-500/40 hover:text-green-400 cursor-default">
                 {tag}
               </span>
             ))}
          </div>
        </div>
      </main>
    </div>
  );
}
