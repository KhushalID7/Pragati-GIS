import { useEffect, useState } from 'react';
import { ScoreBreakdown } from './ScoreBreakdown.tsx';
import type { ScoreResult } from './ScoreBreakdown.tsx';
import type { GeneratedWeights } from './NLQueryChat.tsx';
import { DOMAIN_LABELS, type DomainKey } from '../lib/domains.ts';

interface AnalysisPanelProps {
  clickedCoords: [number, number] | null;
  weights: GeneratedWeights;
  jwtToken: string;
  activeDomain: DomainKey;
}

interface DomainComparisonItem {
  domain: string;
  composite_score: number;
  confidence_score: number;
  advisory: boolean;
  recommendation: string;
  missing_factors: string[];
}

interface DomainComparisonResponse {
  ranked_domains: DomainComparisonItem[];
}

export function AnalysisPanel({ clickedCoords, weights, jwtToken, activeDomain }: AnalysisPanelProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [futureReadiness, setFutureReadiness] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [domainLoading, setDomainLoading] = useState(false);
  const [domainError, setDomainError] = useState<string | null>(null);
  const [domainRanking, setDomainRanking] = useState<DomainComparisonItem[]>([]);
  const [activeDomainScore, setActiveDomainScore] = useState<DomainComparisonItem | null>(null);

  const getScoreTone = (score: number) => {
    if (score >= 75) return 'text-emerald-300 border-emerald-500/40 bg-emerald-950/20';
    if (score >= 55) return 'text-amber-300 border-amber-500/40 bg-amber-950/20';
    return 'text-rose-300 border-rose-500/40 bg-rose-950/20';
  };

  const getDomainLabel = (domain: string) => {
    if (domain in DOMAIN_LABELS) {
      return DOMAIN_LABELS[domain as DomainKey];
    }
    return domain;
  };

  const fetchDomainRanking = async (coords: [number, number]) => {
    setDomainLoading(true);
    setDomainError(null);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/compare-domains`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${jwtToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          latitude: coords[0],
          longitude: coords[1],
          radius_m: 3000,
          domains: ['retail', 'warehouse', 'ev', 'telecom', 'renewable'],
          use_cache: true,
        })
      });

      const data = await res.json() as DomainComparisonResponse | { detail?: string };
      if (!res.ok) {
        throw new Error((data as { detail?: string }).detail || 'Domain comparison failed');
      }

      setDomainRanking((data as DomainComparisonResponse).ranked_domains || []);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Domain comparison failed';
      setDomainError(message);
      setDomainRanking([]);
    }
    setDomainLoading(false);
  };

  const fetchActiveDomain = async (coords: [number, number]) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/evaluate-domain`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${jwtToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          latitude: coords[0],
          longitude: coords[1],
          domain: activeDomain,
          radius_m: 3000,
          use_cache: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Domain evaluation failed');
      }

      setActiveDomainScore({
        domain: data.domain,
        composite_score: data.composite_score,
        confidence_score: data.confidence_score,
        advisory: data.advisory,
        recommendation: data.recommendation,
        missing_factors: data.missing_factors || [],
      });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Domain evaluation failed';
      setDomainError(message);
      setActiveDomainScore(null);
    }
  };

  useEffect(() => {
    if (!clickedCoords || !jwtToken) return;
    void fetchDomainRanking(clickedCoords);
    void fetchActiveDomain(clickedCoords);
  }, [clickedCoords, jwtToken, activeDomain]);

  const handleAnalyze = async () => {
    if (!clickedCoords) return;
    setLoading(true);
    setError(null);
    try {
      const payload = {
        latitude: clickedCoords[0],
        longitude: clickedCoords[1],
        custom_weights: weights,
        radius_m: 3000,
        include_future_readiness: futureReadiness
      };

      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/calculate-score`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${jwtToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Analysis failed');
      
      setResult(data);
    } catch (e: any) {
      setError(e.message);
    }
    setLoading(false);
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-5 shadow-xl">
      <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
        <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
        Site Intelligence
      </h2>
      
      {!clickedCoords ? (
        <div className="flex flex-col items-center justify-center p-6 border border-dashed border-slate-600/50 rounded-xl bg-slate-900/30">
          <svg className="w-10 h-10 text-slate-500 mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          <p className="text-sm text-slate-400 text-center">Place a pin on the map to extract local site metrics.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex bg-slate-900/50 rounded-xl p-3 border border-slate-700 items-center justify-between shadow-inner">
            <span className="text-xs uppercase tracking-widest text-slate-500 font-semibold">Coordinates</span>
            <span className="font-mono text-sm text-indigo-300 tracking-wider">
              {clickedCoords[0].toFixed(5)}, {clickedCoords[1].toFixed(5)}
            </span>
          </div>
          
          <label className="flex items-center gap-3 cursor-pointer group bg-indigo-900/10 p-3 rounded-xl border border-indigo-500/20 hover:border-indigo-500/40 transition-colors">
            <div className="relative flex items-center justify-center">
              <input type="checkbox" checked={futureReadiness}
                onChange={e => setFutureReadiness(e.target.checked)} 
                className="peer appearance-none w-5 h-5 border-2 border-indigo-600 rounded bg-transparent checked:bg-indigo-500 checked:border-indigo-500 transition-all" />
              <svg className="absolute w-3 h-3 text-slate-900 opacity-0 peer-checked:opacity-100 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
            </div>
            <div className="flex flex-col">
              <span className="text-sm text-slate-200 font-medium">Predictive Growth</span>
              <span className="text-[10px] text-indigo-400/80">Activate AI temporal forecast weighting</span>
            </div>
          </label>

          <button onClick={handleAnalyze} disabled={loading}
            className="w-full bg-indigo-600 shadow-lg shadow-indigo-500/20 text-white rounded-xl py-3 text-sm font-bold disabled:opacity-50 hover:bg-indigo-500 transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2 tracking-wide uppercase">
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                Extracting Data...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                Run Micro-Analysis
              </>
            )}
          </button>
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 bg-red-900/20 border border-red-900/50 rounded-xl flex items-start gap-2 text-red-400 text-sm">
          <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          {error}
        </div>
      )}
      
      {result && !loading && (
        <div className="pt-5 mt-5 border-t border-slate-700/50 animate-in slide-in-from-bottom-4 fade-in duration-500">
          <ScoreBreakdown result={result} />
        </div>
      )}

      {clickedCoords && (
        <div className="pt-5 mt-5 border-t border-slate-700/50 space-y-3">
          {activeDomainScore && (
            <div className={`rounded-xl border p-3 ${getScoreTone(activeDomainScore.composite_score)}`}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider opacity-80">Active Domain: {DOMAIN_LABELS[activeDomain]}</p>
                  <p className="text-[11px] opacity-80">Confidence {activeDomainScore.confidence_score.toFixed(1)}%</p>
                </div>
                <p className="font-mono text-xl font-bold">{activeDomainScore.composite_score.toFixed(1)}</p>
              </div>

              <p className="text-xs mt-2 opacity-90">{activeDomainScore.recommendation}</p>
            </div>
          )}

          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">Domain Ranking</h3>
            <button
              onClick={() => void fetchDomainRanking(clickedCoords)}
              disabled={domainLoading}
              className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-600 text-slate-300 hover:border-sky-500/50 hover:text-sky-300 disabled:opacity-50"
            >
              {domainLoading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {domainError && (
            <div className="text-xs text-rose-300 bg-rose-950/20 border border-rose-500/30 rounded-lg p-2.5">
              {domainError}
            </div>
          )}

          {!domainError && domainLoading && domainRanking.length === 0 && (
            <div className="text-xs text-slate-400 bg-slate-900/40 border border-slate-700 rounded-lg p-2.5">
              Computing multi-domain evaluation...
            </div>
          )}

          {domainRanking.map((item, index) => (
            <div key={item.domain} className={`rounded-xl border p-3 ${getScoreTone(item.composite_score)}`}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider opacity-80">#{index + 1} {getDomainLabel(item.domain)}</p>
                  <p className="text-[11px] opacity-80">Confidence {item.confidence_score.toFixed(1)}%</p>
                </div>
                <p className="font-mono text-xl font-bold">{item.composite_score.toFixed(1)}</p>
              </div>

              <p className="text-xs mt-2 opacity-90">{item.recommendation}</p>

              {item.advisory && (
                <p className="text-[11px] mt-2 text-slate-200/90">Advisory: missing data may affect precision.</p>
              )}

              {item.missing_factors?.length > 0 && (
                <p className="text-[11px] mt-1 opacity-80">
                  Missing: {item.missing_factors.join(', ')}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
