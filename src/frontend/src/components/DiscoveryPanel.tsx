import { useState } from 'react';
import type { GeneratedWeights } from './NLQueryChat.tsx';
import type { DomainKey } from '../lib/domains.ts';
import { FALLBACK_DISCOVERY_CATEGORIES, type DomainPageConfig } from '../lib/domainConfig.ts';

const CATEGORIES = [...FALLBACK_DISCOVERY_CATEGORIES];

interface DiscoveryMetadata {
  total_hexes_evaluated: number;
  optimal_hexes_count: number;
  top_score: number;
  avg_score: number;
}

interface DiscoveryPanelProps {
  anchorCoords: [number, number] | null;
  onDiscoveryResult: (geojson: GeoJSON.FeatureCollection, metadata?: DiscoveryMetadata) => void;
  jwtToken: string;
  weights?: GeneratedWeights;
  activeDomain?: DomainKey;
  domainConfig?: DomainPageConfig;
}

export function DiscoveryPanel({ anchorCoords, onDiscoveryResult, jwtToken, weights, activeDomain, domainConfig }: DiscoveryPanelProps) {
  const availableCategories = domainConfig?.discovery.availableCategories?.length
    ? domainConfig.discovery.availableCategories
    : CATEGORIES;

  const [radius, setRadius] = useState(domainConfig?.discovery.defaultRadius ?? 5000);
  const [category, setCategory] = useState(domainConfig?.discovery.defaultCategory ?? availableCategories[0] ?? 'Retail Supermarket');
  const [futureReadiness, setFutureReadiness] = useState(domainConfig?.discovery.defaultFutureReadiness ?? false);
  const [minScore, setMinScore] = useState(domainConfig?.discovery.defaultMinScore ?? 0);
  const [loading, setLoading] = useState(false);
  const [metadata, setMetadata] = useState<DiscoveryMetadata | null>(null);

  const handleDiscover = async () => {
    if (!anchorCoords) return;
    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        latitude: anchorCoords[0],
        longitude: anchorCoords[1],
        radius_m: radius,
        category,
        include_future_readiness: futureReadiness,
        min_score_filter: minScore,
      };

      if (weights) {
        payload.custom_weights = weights;
      }

      if (activeDomain) {
        payload.domain = activeDomain;
      }

      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/discover-zones`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${jwtToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
      });
      
      const data = await res.json();
      if (data && data.metadata) {
        setMetadata(data.metadata);
        onDiscoveryResult(data, data.metadata);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-3xl p-6 shadow-xl space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-black text-white flex items-center gap-3">
          <div className="p-2 bg-green-500/10 rounded-xl text-green-400">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
          DISCOVERY ENGINE
        </h2>
      </div>

      {!anchorCoords && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex items-start gap-3">
          <svg className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
          <p className="text-[11px] font-bold text-amber-200 leading-relaxed uppercase tracking-widest">Click anywhere on the map grid to lock an anchor point.</p>
        </div>
      )}

      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Scan Radius</label>
            <span className="text-[10px] font-black bg-black/40 text-green-400 px-2 py-1 rounded-lg border border-white/5 tracking-widest font-mono">{(radius / 1000).toFixed(1)}KM</span>
          </div>
          <input type="range" min={1000} max={15000} step={500} value={radius}
            onChange={e => setRadius(Number(e.target.value))}
            className="w-full accent-green-500 bg-white/5 h-1.5 rounded-full appearance-none cursor-pointer" />
          <div className="flex justify-between text-[9px] text-slate-600 font-black uppercase tracking-widest px-1">
            <span>Ward (1km)</span><span>City (15km)</span>
          </div>
        </div>

        <div className="space-y-3">
          <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 px-1">Facility Typology</label>
          <div className="relative group">
            <select value={category} onChange={e => setCategory(e.target.value)}
              className="appearance-none block w-full bg-black/40 border border-white/5 text-slate-200 rounded-2xl py-3.5 pl-4 pr-10 text-[11px] font-bold tracking-wider focus:outline-none focus:border-green-500/40 transition-all uppercase custom-scrollbar">
              {availableCategories.map(c => <option key={c} value={c} className="bg-slate-900">{c}</option>)}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-green-400">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Baseline Filter</label>
            <span className="text-[10px] font-black text-green-400 font-mono tracking-widest">{minScore} PTS</span>
          </div>
          <input type="range" min={0} max={80} step={5} value={minScore}
            onChange={e => setMinScore(Number(e.target.value))}
            className="w-full accent-green-500 bg-white/5 h-1.5 rounded-full appearance-none cursor-pointer" />
        </div>

        <label className="flex items-center gap-4 cursor-pointer group bg-black/40 p-4 rounded-2xl border border-white/5 hover:border-green-500/20 transition-all shadow-sm">
          <div className="relative flex items-center justify-center">
            <input type="checkbox" checked={futureReadiness}
              onChange={e => setFutureReadiness(e.target.checked)} 
              className="peer appearance-none w-5 h-5 border-2 border-white/10 rounded bg-black/40 checked:bg-green-500 checked:border-green-500 transition-all" />
            <svg className="absolute w-3 h-3 text-black opacity-0 peer-checked:opacity-100 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-200 leading-none">TEMPORAL GROWTH OVERLAY</span>
            <span className="text-[9px] font-bold text-green-500/60 uppercase tracking-widest mt-1.5">+25% algorithmic weighting for future density</span>
          </div>
        </label>

        <button onClick={handleDiscover} disabled={!anchorCoords || loading}
          className="w-full bg-green-500 text-black rounded-2xl py-4 text-[11px] font-black uppercase tracking-[0.3em] shadow-xl shadow-green-500/10 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-green-400 transition-all active:scale-[0.98] flex justify-center items-center gap-3">
          {loading ? (
             <>
               <svg className="animate-spin h-3.5 w-3.5 text-black" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
               EMITTING RADAR...
             </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              Execute Scan
            </>
          )}
        </button>
      </div>

      {metadata && (
        <div className="mt-8 bg-green-500/10 border border-green-500/20 rounded-[2rem] p-6 animate-nav-slide shadow-2xl">
          <h3 className="text-[9px] font-black text-green-400 uppercase tracking-[0.3em] mb-5 text-center">Telemetry Profile</h3>
          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="bg-black/60 rounded-2xl p-3 border border-white/5">
              <p className="text-[8px] text-slate-500 uppercase font-black tracking-widest mb-1">Evaluated</p>
              <p className="text-xl font-black text-slate-100 tracking-tight">{metadata.total_hexes_evaluated.toLocaleString()}</p>
            </div>
            <div className="bg-black/80 rounded-2xl p-3 border border-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.1)]">
               <p className="text-[8px] text-green-500 uppercase font-black tracking-widest mb-1">Prime Sites</p>
               <p className="text-xl font-black text-green-400 tracking-tight">{metadata.optimal_hexes_count.toLocaleString()}</p>
            </div>
            <div className="bg-black/60 rounded-2xl p-3 border border-white/5">
              <p className="text-[8px] text-slate-500 uppercase font-black tracking-widest mb-1">Peak Score</p>
              <p className="text-xl font-black text-amber-400 tracking-tight">{metadata.top_score.toFixed(1)}</p>
            </div>
            <div className="bg-black/60 rounded-2xl p-3 border border-white/5">
              <p className="text-[8px] text-slate-500 uppercase font-black tracking-widest mb-1">Average</p>
              <p className="text-xl font-black text-slate-300 tracking-tight">{metadata.avg_score.toFixed(1)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Modern Heatmap Legend */}
      <div className="mt-8 pt-6 border-t border-white/5">
        <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-5">Thermodynamic Map Legend</p>
        <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-[11px] font-bold text-slate-400">
          <div className="flex items-center gap-3"><div className="w-2.5 h-2.5 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]" /><span className="uppercase tracking-widest leading-none">&ge; 85: Prime</span></div>
          <div className="flex items-center gap-3"><div className="w-2.5 h-2.5 rounded-full bg-lime-400 shadow-[0_0_10px_rgba(163,230,53,0.5)]" /><span className="uppercase tracking-widest leading-none">70-84: Viable</span></div>
          <div className="flex items-center gap-3"><div className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.5)]" /><span className="uppercase tracking-widest leading-none">50-69: Marginal</span></div>
          <div className="flex items-center gap-3"><div className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" /><span className="uppercase tracking-widest leading-none">&lt; 50: Reject</span></div>
          <div className="col-span-2 flex items-center gap-3 mt-2">
             <div className="w-8 h-1.5 border-b-2 border-green-400 shadow-[0_2px_8px_rgba(74,222,128,0.5)] rounded-full"></div>
             <span className="text-green-300 font-black uppercase tracking-widest text-[9px] pt-1">T5% Optimal Boundary</span>
          </div>
        </div>
      </div>
    </div>
  );
}
