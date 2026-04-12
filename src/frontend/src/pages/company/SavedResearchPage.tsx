import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { DOMAIN_LABELS } from '../../lib/domains.ts';
import { 
  History, 
  MapPin, 
  Zap, 
  Truck, 
  Radio, 
  Sun, 
  Trash2, 
  ChevronRight, 
  ArrowLeft,
  Calendar,
  Layers
} from 'lucide-react';

interface SavedSearch {
  id: string;
  domain: string;
  latitude: number;
  longitude: number;
  composite_score: number;
  analysis_data: any;
  catchment_data: any;
  created_at: string;
}

export function SavedResearchPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const jwtToken = session?.access_token || '';
  
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSearches = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/saved-research`, {
        headers: {
          Authorization: `Bearer ${jwtToken}`,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch past searches');
      const data = await res.json();
      setSearches(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (jwtToken) fetchSearches();
  }, [jwtToken]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this research?')) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/saved-research/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${jwtToken}`,
        },
      });
      if (!res.ok) throw new Error('Failed to delete');
      setSearches(searches.filter(s => s.id !== id));
    } catch (e: any) {
      alert(e.message);
    }
  };

  const getDomainIcon = (domain: string) => {
    switch (domain) {
      case 'retail': return <MapPin className="text-pink-400" />;
      case 'warehouse': return <Truck className="text-amber-400" />;
      case 'ev': return <Zap className="text-emerald-400" />;
      case 'telecom': return <Radio className="text-blue-400" />;
      case 'renewable': return <Sun className="text-orange-400" />;
      default: return <Layers className="text-indigo-400" />;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400 bg-green-400/10 border-green-400/20';
    if (score >= 60) return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
    if (score >= 40) return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
    return 'text-red-400 bg-red-400/10 border-red-400/20';
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      {/* Navigation Header */}
      <nav className="border-b border-white/5 bg-slate-900/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link 
              to="/company/domain/retail"
              className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all"
            >
              <ArrowLeft size={20} />
            </Link>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-green-400" />
                <h1 className="text-xl font-black uppercase tracking-tighter text-white">Past Searches</h1>
              </div>
              <p className="text-[10px] uppercase tracking-[0.3em] font-black text-slate-500 mt-1">Research Archive</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-4 bg-white/5 border border-white/5 px-4 py-2 rounded-2xl">
             <div className="flex flex-col text-right">
               <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Archive Size</span>
               <span className="text-xs font-black text-white">{searches.length} Saved Sites</span>
             </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-4">
             <div className="w-12 h-12 border-4 border-slate-700 border-t-green-400 rounded-full animate-spin"></div>
             <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Decrypting Archive...</p>
          </div>
        ) : error ? (
          <div className="p-8 rounded-3xl bg-red-500/5 border border-red-500/20 text-center max-w-lg mx-auto">
            <h3 className="text-red-400 font-black mb-2 uppercase tracking-widest">Access Protocol Failed</h3>
            <p className="text-xs text-slate-500">{error}</p>
          </div>
        ) : searches.length === 0 ? (
          <div className="py-32 flex flex-col items-center justify-center text-center">
             <div className="w-20 h-20 rounded-[2.5rem] bg-slate-900/50 border border-white/5 flex items-center justify-center mb-8 shadow-2xl">
                <History size={32} className="text-slate-700" />
             </div>
             <h2 className="text-2xl font-black text-white mb-3">Archive is Empty</h2>
             <p className="text-slate-500 text-sm max-w-sm mb-8 font-medium leading-relaxed">
               You haven't saved any site research yet. Run a site analysis on the map and click 
               <span className="text-green-400 px-2 font-bold italic">"Save Research"</span> to start building your portfolio.
             </p>
             <Link 
               to="/company/domain/retail"
               className="px-8 py-3 rounded-2xl bg-green-500 text-black font-black uppercase tracking-widest hover:bg-green-400 transition-all hover:scale-105 shadow-xl shadow-green-500/10"
             >
               Explore Live Map
             </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {searches.map((search) => (
              <div 
                key={search.id}
                className="group relative bg-slate-900/40 border border-white/5 rounded-[2.5rem] overflow-hidden hover:border-green-500/30 transition-all duration-500 hover:shadow-2xl hover:shadow-green-500/5"
              >
                {/* Background Glow */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/5 blur-[60px] -mr-16 -mt-16 group-hover:bg-green-500/10 transition-all duration-500"></div>

                <div className="p-8 flex flex-col h-full relative z-10">
                  {/* Top Bar */}
                  <div className="flex items-start justify-between mb-8">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform duration-500">
                        {getDomainIcon(search.domain)}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">{DOMAIN_LABELS[search.domain as keyof typeof DOMAIN_LABELS]}</span>
                        <div className="flex items-center gap-2 text-slate-300">
                           <MapPin size={12} className="text-slate-500" />
                           <span className="text-xs font-bold leading-none">{search.analysis_data?.location_context?.city || 'Selected Site'}</span>
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleDelete(search.id)}
                      className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center text-slate-500 hover:text-red-400 hover:bg-red-400/10 hover:border-red-400/20 transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Score Area */}
                  <div className="mb-8">
                    <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-600 mb-4">Readiness Score</p>
                    <div className="flex items-end gap-3">
                      <h3 className={`text-6xl font-black tracking-tighter ${getScoreColor(search.composite_score).split(' ')[0]}`}>
                        {Math.round(search.composite_score)}
                      </h3>
                      <div className={`px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-widest mb-1.5 ${getScoreColor(search.composite_score)}`}>
                        {search.composite_score >= 80 ? 'Optimal' : search.composite_score >= 60 ? 'Strong' : 'Average'}
                      </div>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/5 mt-auto">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-slate-600">
                        <Calendar size={10} />
                        Analyzed
                      </div>
                      <span className="text-[10px] font-bold text-slate-400">
                        {new Date(search.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1 text-right">
                      <div className="flex items-center justify-end gap-1.5 text-[9px] font-black uppercase tracking-widest text-slate-600">
                        Coordinates
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 font-mono">
                        {search.latitude.toFixed(4)}, {search.longitude.toFixed(4)}
                      </span>
                    </div>
                  </div>

                  {/* Action */}
                  <button 
                    onClick={() => navigate(`/company/domain/${search.domain}?lat=${search.latitude}&lng=${search.longitude}`)}
                    className="mt-8 w-full py-4 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center gap-3 text-[11px] font-black uppercase tracking-[0.2em] text-slate-300 hover:bg-white/10 hover:text-white hover:border-green-500/30 transition-all group/btn"
                  >
                    Load in Workspace
                    <ChevronRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
