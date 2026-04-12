export interface ScoreResult {
  composite_score: number;
  score_tier: string;
  threshold_passed: boolean;
  score_future_growth?: number;
  nl_query_used?: boolean;
  layers: {
    [key: string]: {
      raw_score: number;
      weighted_contribution: number;
    }
  };
  nearest_features: {
    highway_m: number;
    metro_stop_m: number;
    competitors_within_1km: number;
  };
  plain_language_signals?: {
    [key: string]: string;
  };
}

function scoreColor(score: number): { text: string, bg: string, ring: string, bar: string } {
  if (score >= 85) return { text: 'text-green-400', bg: 'bg-green-500/10', ring: 'ring-green-500/50', bar: 'bg-green-500 shadow-[0_0_8px_rgba(74,222,128,0.4)]' };
  if (score >= 70) return { text: 'text-emerald-400', bg: 'bg-emerald-500/10', ring: 'ring-emerald-500/50', bar: 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.3)]' };
  if (score >= 50) return { text: 'text-amber-400', bg: 'bg-amber-500/10', ring: 'ring-amber-500/50', bar: 'bg-amber-400' };
  return { text: 'text-red-400', bg: 'bg-red-500/10', ring: 'ring-red-500/50', bar: 'bg-red-500' };
}

export function ScoreBreakdown({ result }: { result: ScoreResult }) {
  const colors = scoreColor(result.composite_score);

  return (
    <div className="space-y-6">
      {/* Composite Score Badge */}
      <div className="flex items-center gap-6">
        <div className={`shrink-0 w-28 h-28 rounded-full flex items-center justify-center relative ${colors.bg} border border-white/5 ring-1 ${colors.ring} shadow-2xl`}
          data-testid="composite-score-badge">
          <div className="absolute inset-0 rounded-full border-t-2 border-white/10 -rotate-45"></div>
          <span className={`text-5xl font-black tracking-tighter ${colors.text} drop-shadow-[0_0_15px_rgba(74,222,128,0.2)]`} data-testid="composite-score-value">
            {result.composite_score.toFixed(0)}
          </span>
        </div>
        <div className="space-y-2">
          <p className={`text-2xl font-black uppercase tracking-[0.2em] ${colors.text} drop-shadow-sm leading-tight text-glow-green`}>{result.score_tier}</p>
          <div className="flex flex-wrap gap-2">
            {!result.threshold_passed && (
              <p className="text-[9px] text-red-400 font-black uppercase tracking-widest bg-red-500/10 px-2 py-1 rounded-lg border border-red-500/20">
                ⚠ Population Gate
              </p>
            )}
            {result.nl_query_used && (
              <p className="text-[9px] text-green-400 font-black uppercase tracking-widest bg-green-500/10 px-2 py-1 rounded-lg border border-green-500/20">
                ✦ AI Optimized
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-[10px] font-black text-slate-600 uppercase tracking-[0.3em] pb-1">Primary Vectors</h3>
        {Object.entries(result.layers).map(([layer, data]) => (
          <div key={layer} className="bg-black/40 p-4 rounded-2xl border border-white/5 group hover:border-green-500/20 transition-all">
            <div className="flex justify-between text-[10px] text-slate-500 mb-2 items-end">
              <span className="uppercase font-black tracking-widest text-slate-300 transition-colors group-hover:text-green-400">{layer.replace('_', ' ')}</span>
              <span className="font-mono font-bold tracking-tight">
                {data.raw_score.toFixed(0)} <span className="text-slate-700">|</span> <span className="text-green-400 font-black text-xs">{(data.weighted_contribution * 10).toFixed(1)}</span>
              </span>
            </div>
            <div className="w-full bg-white/5 rounded-full h-1 overflow-hidden shadow-inner">
              <div className={`h-full rounded-full ${colors.bar} transition-all duration-1000 ease-out`}
                style={{ width: `${data.raw_score}%` }} />
            </div>
            {result.plain_language_signals?.[layer] && (
              <p className="text-[10px] font-bold text-slate-500 mt-2 italic leading-relaxed">"{result.plain_language_signals[layer]}"</p>
            )}
          </div>
        ))}
        {result.score_future_growth !== undefined && (
          <div className="bg-green-500/5 p-4 rounded-2xl border border-green-500/20 shadow-lg shadow-green-500/5 animate-radar">
            <div className="flex justify-between text-[10px] text-green-400 mb-2 items-end">
              <span className="uppercase font-black tracking-[0.2em] flex items-center gap-2">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                Temporal Growth Index
              </span>
              <span className="font-mono font-black text-xs tracking-widest">{result.score_future_growth.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-black/40 rounded-full h-1.5 overflow-hidden shadow-inner">
              <div className="bg-green-500 h-full rounded-full transition-all duration-[1.5s] ease-out shadow-[0_0_12px_rgba(74,222,128,0.5)]"
                style={{ width: `${result.score_future_growth}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* Contextual Proximity */}
      <div className="pt-2">
         <h3 className="text-[10px] font-black text-slate-600 uppercase tracking-[0.3em] pb-3">Proximity Matrix</h3>
         <div className="border border-white/5 rounded-[1.5rem] divide-y divide-white/5 text-[11px] font-bold overflow-hidden bg-black/40">
          <div className="flex justify-between px-5 py-4 group hover:bg-white/5 transition-colors">
            <span className="text-slate-400 flex items-center gap-3 uppercase tracking-widest text-[9px]">
              <svg className="w-3.5 h-3.5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
              Highway Access
            </span>
            <span className="font-mono text-slate-200 tracking-widest">{result.nearest_features.highway_m.toFixed(0)}m</span>
          </div>
          <div className="flex justify-between px-5 py-4 group hover:bg-white/5 transition-colors">
            <span className="text-slate-400 flex items-center gap-3 uppercase tracking-widest text-[9px]">
               <svg className="w-3.5 h-3.5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
               Transit Hub
            </span>
            <span className="font-mono text-slate-200 tracking-widest">{result.nearest_features.metro_stop_m.toFixed(0)}m</span>
          </div>
          <div className="flex justify-between px-5 py-4 group hover:bg-white/5 transition-colors">
            <span className="text-slate-300 flex items-center gap-3 uppercase tracking-widest text-[9px]">
              <svg className="w-3.5 h-3.5 text-amber-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              Competitor Density
            </span>
            <span className="font-mono text-amber-400 text-sm font-black tracking-widest">{result.nearest_features.competitors_within_1km} Sites</span>
          </div>
        </div>
      </div>
    </div>
  );
}
