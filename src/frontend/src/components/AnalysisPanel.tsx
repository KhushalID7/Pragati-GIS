import { useEffect, useState } from 'react';
import { DOMAIN_LABELS, type DomainKey } from '../lib/domains.ts';
import { ShieldCheck, MapPin, Truck, Zap, Radio, Sun, ChevronRight, Clock } from 'lucide-react';

interface AnalysisPanelProps {
  clickedCoords: [number, number] | null;
  jwtToken: string;
  activeDomain: DomainKey;
  onCatchmentUpdate?: (polygons: any[]) => void;
}

interface AnalysisData {
  composite_score: number;
  domain: string;
  pillars: Record<string, { score: number; reason: string }>;
  location_context: {
    city: string;
    is_built_up: boolean;
  };
}

interface CatchmentArea {
  minutes: number;
  geometry: any;
}

export function AnalysisPanel({ clickedCoords, jwtToken, activeDomain, onCatchmentUpdate }: AnalysisPanelProps) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AnalysisData | null>(null);
  const [catchment, setCatchment] = useState<CatchmentArea[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalysis = async (coords: [number, number]) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({
          latitude: coords[0], // Latitude (was coords[1])
          longitude: coords[1], // Longitude (was coords[0])
          domain: activeDomain
        }),
      });

      if (!res.ok) throw new Error('Analysis request failed');
      const json = await res.json();
      setData(json.data.analysis);
      setCatchment(json.data.catchment || []);
      
      if (onCatchmentUpdate) {
        onCatchmentUpdate(json.data.catchment || []);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (clickedCoords) {
      fetchAnalysis(clickedCoords);
    }
  }, [clickedCoords, activeDomain]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400';
    if (score >= 60) return 'text-blue-400';
    if (score >= 40) return 'text-amber-400';
    return 'text-rose-400';
  };

  const getDomainIcon = () => {
    switch (activeDomain) {
      case 'retail': return <MapPin className="w-5 h-5 text-pink-400" />;
      case 'warehouse': return <Truck className="w-5 h-5 text-amber-400" />;
      case 'ev': return <Zap className="w-5 h-5 text-emerald-400" />;
      case 'telecom': return <Radio className="w-5 h-5 text-blue-400" />;
      case 'renewable': return <Sun className="w-5 h-5 text-orange-400" />;
      default: return <ShieldCheck className="w-5 h-5 text-indigo-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {!clickedCoords ? (
        <div className="p-8 border-2 border-dashed border-white/5 rounded-3xl bg-white/5 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center mb-4">
            <MapPin className="w-6 h-6 text-slate-500 animate-pulse" />
          </div>
          <h3 className="text-white font-bold mb-1">Select a Site</h3>
          <p className="text-xs text-slate-400">Click anywhere on the map to run a domain-specific readiness analysis.</p>
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/10">
                {getDomainIcon()}
              </div>
              <div>
                <h3 className="text-white font-bold leading-none">{DOMAIN_LABELS[activeDomain]}</h3>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Site Readiness Report</p>
              </div>
            </div>
            {loading && (
              <div className="flex items-center gap-2 text-[10px] text-blue-400 font-bold uppercase tracking-widest">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping"></div>
                Analyzing...
              </div>
            )}
          </div>

          {/* Error State */}
          {error && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-400 text-xs mb-4">
              {error}
            </div>
          )}

          {/* Main Score Area */}
          {data && (
            <div className="space-y-6">
              <div className="relative p-6 rounded-3xl bg-white/5 border border-white/10 overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-3xl -mr-16 -mt-16 rounded-full group-hover:bg-indigo-500/20 transition-all duration-700"></div>
                
                <div className="flex items-end justify-between relative z-10">
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest leading-none">Composite Readiness</p>
                    <h2 className={`text-6xl font-black tracking-tighter ${getScoreColor(data.composite_score)}`}>
                      {data.composite_score}<span className="text-2xl text-slate-600">/100</span>
                    </h2>
                  </div>
                  <div className="text-right">
                    <div className="px-2 py-1 rounded-md bg-white/10 text-[10px] text-slate-300 font-bold inline-block mb-1">
                      {data.location_context.city}
                    </div>
                    <p className="text-[10px] text-slate-500">{data.location_context.is_built_up ? 'Built-up Area' : 'Open Terrain'}</p>
                  </div>
                </div>

                <div className="mt-6 w-full h-1 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-1000 ease-out bg-gradient-to-r from-indigo-500 to-blue-500`}
                    style={{ width: `${data.composite_score}%` }}
                  ></div>
                </div>
              </div>

              {/* Pillars */}
              <div className="space-y-3">
                <p className="text-[10px] text-slate-500 uppercase tracking-widest pl-1 font-bold">Analysis Pillars</p>
                {Object.entries(data.pillars).map(([key, pillar]) => (
                  <div key={key} className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-white/20 transition-all group">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-300 font-bold capitalize">{key.replace('_', ' ')}</span>
                      <span className={`text-xs font-black ${getScoreColor(pillar.score)}`}>{pillar.score}%</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-medium">{pillar.reason}</p>
                  </div>
                ))}
              </div>

              {/* Catchment Info */}
              {catchment.length > 0 && (
                <div className="pt-4 border-t border-white/5">
                  <div className="flex items-center gap-2 text-[10px] text-slate-500 uppercase tracking-widest mb-4 font-bold">
                    <Clock className="w-3 h-3" />
                    Accessibility Reach (Isochrones)
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {catchment.map(c => (
                      <div key={c.minutes} className="p-3 rounded-2xl bg-white/5 border border-white/5 text-center">
                        <p className="text-[10px] text-slate-500 mb-1">{c.minutes}m</p>
                        <p className="text-xs text-slate-200 font-bold">Optimal</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
