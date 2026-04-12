import { useEffect, useState } from 'react';
import type { GeneratedWeights } from './NLQueryChat.tsx';
import { DOMAIN_LABELS, type DomainKey } from '../lib/domains.ts';
import { ShieldCheck, MapPin, Truck, Zap, Radio, Sun, Clock, Bookmark, BookmarkCheck } from 'lucide-react';

interface AnalysisPanelProps {
  clickedCoords: [number, number] | null;
  jwtToken: string;
  weights: GeneratedWeights;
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

export function AnalysisPanel({ clickedCoords, jwtToken, weights, activeDomain, onCatchmentUpdate }: AnalysisPanelProps) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AnalysisData | null>(null);
  const [catchment, setCatchment] = useState<CatchmentArea[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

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
          latitude: coords[0],
          longitude: coords[1],
          domain: activeDomain,
          weights: weights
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
      setIsSaved(false);
    }
  };

  const handleSave = async () => {
    if (!data || isSaving || isSaved) return;
    setIsSaving(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/saved-research`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({
          domain: activeDomain,
          latitude: clickedCoords![0],
          longitude: clickedCoords![1],
          composite_score: data.composite_score,
          analysis_data: data,
          catchment_data: catchment
        }),
      });

      if (!res.ok) throw new Error('Failed to save research');
      setIsSaved(true);
    } catch (e: any) {
      setError(`Save failed: ${e.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (clickedCoords) {
      fetchAnalysis(clickedCoords);
    }
  }, [clickedCoords, activeDomain]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-emerald-400';
    if (score >= 40) return 'text-amber-400';
    return 'text-red-400';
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
              <div className="w-10 h-10 rounded-xl bg-black/40 flex items-center justify-center border border-white/10">
                {getDomainIcon()}
              </div>
              <div>
                <h3 className="text-white font-black leading-none">{DOMAIN_LABELS[activeDomain]}</h3>
                <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] mt-1.5 opacity-80">Site Readiness Report</p>
              </div>
            </div>
            {loading ? (
              <div className="flex items-center gap-2 text-[10px] text-green-400 font-bold uppercase tracking-widest">
                <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-radar shadow-[0_0_8px_rgba(74,222,128,0.5)]"></div>
                Analyzing...
              </div>
            ) : data && (
              <button
                onClick={handleSave}
                disabled={isSaving || isSaved}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all font-black text-[9px] uppercase tracking-widest ${
                  isSaved 
                    ? 'bg-green-500/20 border-green-500/50 text-green-400' 
                    : 'bg-white/5 border-white/10 text-slate-400 hover:border-green-500/50 hover:text-green-400'
                }`}
              >
                {isSaving ? (
                  <div className="w-3 h-3 border-2 border-slate-700 border-t-green-400 rounded-full animate-spin"></div>
                ) : isSaved ? (
                  <BookmarkCheck className="w-3.5 h-3.5" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5" />
                )}
                {isSaved ? 'Saved' : 'Save Research'}
              </button>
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
              <div className="relative p-7 rounded-[2.5rem] bg-black/40 border border-white/5 overflow-hidden group shadow-2xl">
                <div className="absolute top-0 right-0 w-48 h-48 bg-green-500/5 blur-[80px] -mr-24 -mt-24 rounded-full group-hover:bg-green-500/10 transition-all duration-700"></div>
                
                <div className="flex items-end justify-between relative z-10">
                  <div className="space-y-2">
                    <p className="text-[9px] text-slate-500 uppercase tracking-[0.3em] font-black">Composite Readiness</p>
                    <h2 className={`text-7xl font-black tracking-tighter ${getScoreColor(data.composite_score)}`}>
                      {data.composite_score}<span className="text-2xl text-slate-600 ml-1">/100</span>
                    </h2>
                  </div>
                  <div className="text-right pb-1">
                    <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/5 text-[10px] text-green-400 font-black uppercase tracking-widest inline-block mb-2">
                      {data.location_context.city}
                    </div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{data.location_context.is_built_up ? 'Built-up Area' : 'Open Terrain'}</p>
                  </div>
                </div>

                <div className="mt-8 w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-1000 ease-out bg-green-500 shadow-[0_0_12px_rgba(74,222,128,0.4)]`}
                    style={{ width: `${data.composite_score}%` }}
                  ></div>
                </div>
              </div>

              {/* Pillars */}
              <div className="space-y-3">
                <p className="text-[9px] text-slate-500 uppercase tracking-[0.3em] pl-1 font-black">Analysis Pillars</p>
                {Object.entries(data.pillars).map(([key, pillar]) => (
                  <div key={key} className="p-5 rounded-[2rem] bg-black/40 border border-white/5 hover:border-green-500/20 transition-all group">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] text-slate-300 font-black uppercase tracking-widest leading-none">{key.replace('_', ' ')}</span>
                      <span className={`text-xs font-black ${getScoreColor(pillar.score)}`}>{pillar.score}%</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed font-bold italic">"{pillar.reason}"</p>
                  </div>
                ))}
              </div>

              {/* Catchment Info */}
              {catchment.length > 0 && (
                <div className="pt-6 border-t border-white/5">
                  <div className="flex items-center gap-3 text-[9px] text-slate-500 uppercase tracking-[0.3em] mb-5 font-black">
                    <Clock className="w-3.5 h-3.5 text-green-500" />
                    Reach Parameters
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {catchment.map(c => (
                      <div key={c.minutes} className="p-4 rounded-[1.5rem] bg-black/40 border border-white/5 text-center group hover:border-green-500/20 transition-all">
                        <p className="text-[10px] font-black text-slate-500 mb-1.5 uppercase tracking-widest">{c.minutes}m</p>
                        <p className="text-xs text-green-400 font-black">Optimal</p>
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
