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
  if (score >= 85) return { text: 'text-emerald-400', bg: 'bg-emerald-500/10', ring: 'ring-emerald-500/50', bar: 'bg-emerald-500' };
  if (score >= 70) return { text: 'text-lime-400', bg: 'bg-lime-500/10', ring: 'ring-lime-500/50', bar: 'bg-lime-400' };
  if (score >= 50) return { text: 'text-amber-400', bg: 'bg-amber-500/10', ring: 'ring-amber-500/50', bar: 'bg-amber-400' };
  return { text: 'text-red-400', bg: 'bg-red-500/10', ring: 'ring-red-500/50', bar: 'bg-red-500' };
}

export function ScoreBreakdown({ result }: { result: ScoreResult }) {
  const colors = scoreColor(result.composite_score);

  return (
    <div className="space-y-6">
      {/* Composite Score Badge */}
      <div className="flex items-center gap-5">
        <div className={`shrink-0 w-24 h-24 rounded-full flex items-center justify-center relative ${colors.bg} ring-2 ring-offset-2 ring-offset-slate-800 ${colors.ring} shadow-[0_0_20px_rgba(0,0,0,0.3)] inset-shadow`}
          data-testid="composite-score-badge">
          <div className="absolute inset-0 rounded-full border-t-2 border-white/20 -rotate-45"></div>
          <span className={`text-4xl font-black tracking-tight ${colors.text}`} data-testid="composite-score-value">
            {result.composite_score.toFixed(0)}
          </span>
        </div>
        <div className="space-y-1">
          <p className={`text-2xl font-black uppercase tracking-widest ${colors.text} drop-shadow-sm`}>{result.score_tier}</p>
          {!result.threshold_passed && (
            <p className="text-xs text-red-400 font-medium bg-red-900/30 px-2 py-1 rounded inline-block border border-red-500/30">
              ⚠ Population Gate Failed
            </p>
          )}
          {result.nl_query_used && (
            <p className="text-xs text-purple-300 bg-purple-900/30 px-2 py-1 rounded inline-block border border-purple-500/30">
              ✦ AI Weighted Profile
            </p>
          )}
        </div>
      </div>

      {/* Layer Breakdown */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest border-b border-slate-700/50 pb-1 mb-3">Layer Contributions</h3>
        {Object.entries(result.layers).map(([layer, data]) => (
          <div key={layer} className="bg-slate-900/30 p-2.5 rounded-lg border border-white/5 group">
            <div className="flex justify-between text-xs text-slate-400 mb-1.5 items-end">
              <span className="capitalize font-semibold text-slate-300 tracking-wide">{layer.replace('_', ' ')}</span>
              <span className="font-mono text-[10px] group-hover:text-amber-300 transition-colors">
                {data.raw_score.toFixed(0)} <span className="text-slate-600">→</span> <span className="text-amber-400 font-bold">{data.weighted_contribution.toFixed(1)}</span>
              </span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 shadow-inner overflow-hidden">
              <div className={`h-full rounded-full ${colors.bar} shadow-[0_0_8px_currentColor] transition-all duration-1000 ease-out`}
                style={{ width: `${data.raw_score}%` }} />
            </div>
            {result.plain_language_signals?.[layer] && (
              <p className="text-[10px] text-slate-500 mt-1.5 italic leading-snug">{result.plain_language_signals[layer]}</p>
            )}
          </div>
        ))}
        {result.score_future_growth !== undefined && (
          <div className="bg-indigo-900/10 p-2.5 rounded-lg border border-indigo-500/20">
            <div className="flex justify-between text-xs text-indigo-300 mb-1.5 items-end">
              <span className="capitalize font-semibold tracking-wide flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                AI Future Growth
              </span>
              <span className="font-mono font-bold text-indigo-400">{result.score_future_growth.toFixed(1)} %ile</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 shadow-inner overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_8px_rgba(99,102,241,0.5)]"
                style={{ width: `${result.score_future_growth}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* Nearest Features */}
      <div>
         <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest border-b border-slate-700/50 pb-1 mb-3">Contextual Proximity</h3>
         <div className="border border-slate-700/50 rounded-xl divide-y divide-slate-700/50 text-sm overflow-hidden bg-slate-900/30">
          <div className="flex justify-between px-4 py-2.5 group hover:bg-slate-800/50 transition-colors">
            <span className="text-slate-400 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
              Primary Highway
            </span>
            <span className="font-mono text-slate-200">{result.nearest_features.highway_m.toFixed(0)} m</span>
          </div>
          <div className="flex justify-between px-4 py-2.5 group hover:bg-slate-800/50 transition-colors">
            <span className="text-slate-400 flex items-center gap-2">
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
               Transit Hub
            </span>
            <span className="font-mono text-slate-200">{result.nearest_features.metro_stop_m.toFixed(0)} m</span>
          </div>
          <div className="flex justify-between px-4 py-2.5 group hover:bg-slate-800/50 transition-colors">
            <span className="text-slate-400 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              Local Competitors (1km)
            </span>
            <span className="font-mono text-amber-400 text-base font-bold">{result.nearest_features.competitors_within_1km}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
