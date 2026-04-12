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
    <div className="bg-slate-800/50 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-5 shadow-xl">
      <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
        <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        Discovery Engine
      </h2>

      {!anchorCoords && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 mb-4 flex items-start gap-3">
          <svg className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
          <p className="text-sm text-amber-200">Click anywhere on the map grid to lock an anchor point.</p>
        </div>
      )}

      <div className="space-y-5">
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-medium text-slate-300">Scan Radius</label>
            <span className="text-xs font-mono bg-slate-900/50 text-blue-400 px-2 py-0.5 rounded-lg border border-slate-700">{(radius / 1000).toFixed(1)} km</span>
          </div>
          <input type="range" min={1000} max={15000} step={500} value={radius}
            onChange={e => setRadius(Number(e.target.value))}
            className="w-full accent-blue-500 bg-slate-700 h-1.5 rounded-lg appearance-none cursor-pointer" />
          <div className="flex justify-between text-[10px] text-slate-500 mt-1.5 uppercase font-semibold">
            <span>Niche (1km)</span><span>Ward (5km)</span><span>City (15km)</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">Facility Typology</label>
          <div className="relative">
            <select value={category} onChange={e => setCategory(e.target.value)}
              className="appearance-none block w-full bg-slate-900/50 border border-slate-700 text-slate-200 rounded-xl py-2.5 pl-3 pr-10 text-sm focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 focus:outline-none transition-all">
              {availableCategories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-medium text-slate-300">Minimum Baseline Score</label>
            <span className="text-xs font-mono text-slate-400">{minScore} pts</span>
          </div>
          <input type="range" min={0} max={80} step={5} value={minScore}
            onChange={e => setMinScore(Number(e.target.value))}
            className="w-full accent-blue-500 bg-slate-700 h-1.5 rounded-lg appearance-none cursor-pointer" />
        </div>

        <label className="flex items-center gap-3 cursor-pointer group bg-slate-900/30 p-3 rounded-xl border border-slate-700/50 hover:border-slate-600 transition-colors">
          <div className="relative flex items-center justify-center">
            <input type="checkbox" checked={futureReadiness}
              onChange={e => setFutureReadiness(e.target.checked)} 
              className="peer appearance-none w-5 h-5 border-2 border-slate-600 rounded bg-transparent checked:bg-emerald-500 checked:border-emerald-500 transition-all" />
            <svg className="absolute w-3 h-3 text-slate-900 opacity-0 peer-checked:opacity-100 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
          </div>
          <div className="flex flex-col">
            <span className="text-sm text-slate-200 font-medium">Predictive Growth Overlay</span>
            <span className="text-[10px] text-slate-500">+25% algorithmic weighting for future density</span>
          </div>
        </label>

        <button onClick={handleDiscover} disabled={!anchorCoords || loading}
          className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl py-3 text-sm font-bold shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-blue-500/40 transform hover:-translate-y-0.5 active:translate-y-0 transition-all uppercase tracking-wider flex justify-center items-center gap-2">
          {loading ? (
             <>
               <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
               Scanning Topography...
             </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              Execute Scan
            </>
          )}
        </button>
      </div>

      {metadata && (
        <div className="mt-5 bg-blue-900/10 border border-blue-500/20 rounded-xl p-4 animate-in fade-in slide-in-from-top-4">
          <h3 className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3 text-center">Telemetry Results</h3>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="bg-slate-900/50 rounded-lg p-2">
              <p className="text-[10px] text-slate-400 uppercase">Evaluated</p>
              <p className="text-lg font-mono text-slate-200">{metadata.total_hexes_evaluated.toLocaleString()}</p>
            </div>
            <div className="bg-slate-900/50 rounded-lg p-2 ring-1 ring-emerald-500/30">
               <p className="text-[10px] text-emerald-400 uppercase">Optimal Targets</p>
               <p className="text-lg font-mono text-emerald-300 font-bold">{metadata.optimal_hexes_count.toLocaleString()}</p>
            </div>
            <div className="bg-slate-900/50 rounded-lg p-2">
              <p className="text-[10px] text-slate-400 uppercase">Peak Score</p>
              <p className="text-lg font-mono text-amber-400">{metadata.top_score.toFixed(1)}</p>
            </div>
            <div className="bg-slate-900/50 rounded-lg p-2">
              <p className="text-[10px] text-slate-400 uppercase">Avg Score</p>
              <p className="text-lg font-mono text-slate-300">{metadata.avg_score.toFixed(1)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Modern Heatmap Legend */}
      <div className="mt-5 pt-4 border-t border-slate-700/50">
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Thermodynamic Map Legend</p>
        <div className="grid grid-cols-2 gap-2 text-xs text-slate-300">
          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" /><span>&ge; 85: Prime</span></div>
          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,0.5)]" /><span>70-84: Viable</span></div>
          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]" /><span>50-69: Marginal</span></div>
          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" /><span>&lt; 50: Reject</span></div>
          <div className="col-span-2 flex items-center gap-2 mt-1">
             <div className="w-6 h-1 border-b-2 border-blue-500 shadow-[0_1px_4px_rgba(59,130,246,0.5)]"></div>
             <span className="text-blue-200 font-semibold">T5% Optimal Boundary</span>
          </div>
        </div>
      </div>
    </div>
  );
}
