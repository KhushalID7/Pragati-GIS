import { useState } from 'react';

const EXAMPLE_QUERIES = [
  "High literacy area, low competitor density",
  "Near highways, away from flood zones",
  "High income, near anchor malls for a cafe",
  "EV charger: near traffic and cafes",
];

export interface GeneratedWeights {
  weight_demographic: number;
  weight_transport: number;
  weight_poi: number;
  weight_land_use: number;
  weight_environmental: number;
}

interface NLQueryResult {
  generated_weights: GeneratedWeights;
  decay_function: string;
  competitor_density_cap: number;
  reasoning: string;
  validation_passed: boolean;
  retried: boolean;
  latency_ms: number;
  detail?: string;
}

interface NLQueryChatProps {
  onWeightsGenerated: (weights: GeneratedWeights) => void;
  jwtToken: string;
}

export function NLQueryChat({ onWeightsGenerated, jwtToken }: NLQueryChatProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NLQueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleTranslate = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/nl-to-weights`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${jwtToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const data: NLQueryResult = await res.json();
      if (!res.ok) throw new Error(data.detail ?? 'Translation failed');
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-5 shadow-xl transition-all">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
          AI Site Advisor
        </h2>
        <span className="text-[10px] bg-purple-500/20 border border-purple-500/30 text-purple-300 rounded-full px-2.5 py-1 tracking-wider uppercase font-semibold">
          Powered by Claude
        </span>
      </div>

      <textarea value={query} onChange={e => setQuery(e.target.value)}
        placeholder="Describe your ideal location criteria..."
        className="w-full bg-slate-900/50 border border-slate-700 text-slate-200 placeholder-slate-500 rounded-xl p-3 text-sm resize-none h-24 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all"
      />

      <div className="flex flex-wrap gap-2 mt-3 mb-4">
        {EXAMPLE_QUERIES.map(q => (
          <button key={q} onClick={() => setQuery(q)}
            className="text-xs bg-slate-700/50 border border-slate-600/50 text-slate-300 rounded-lg px-2.5 py-1.5 hover:bg-slate-600 hover:text-white transition-colors duration-200">
            {q}
          </button>
        ))}
      </div>

      <button onClick={handleTranslate} disabled={!query.trim() || loading}
        className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl py-2.5 text-sm font-semibold shadow-lg shadow-purple-500/20 disabled:opacity-50 hover:shadow-purple-500/40 transform hover:-translate-y-0.5 active:translate-y-0 transition-all">
        {loading ? (
          <div className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Analyzing criteria...
          </div>
        ) : 'Translate to Weights'}
      </button>

      {error && <p className="text-sm text-red-400 mt-3 p-2 bg-red-900/20 border border-red-900/50 rounded-lg">{error}</p>}

      {result && (
        <div className="mt-5 space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="bg-purple-900/20 border border-purple-500/20 rounded-xl p-4 text-sm text-purple-200">
            <p className="font-semibold text-purple-300 mb-2 flex items-center gap-2">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/></svg>
              AI Reasoning
            </p>
            <p className="leading-relaxed opacity-90">{result.reasoning}</p>
          </div>

          <div className="space-y-3 bg-slate-900/40 rounded-xl p-4 border border-slate-700/50">
            {Object.entries(result.generated_weights).map(([key, val]) => (
              <div key={key} className="flex justify-between items-center group">
                <span className="text-xs uppercase tracking-wider text-slate-400 group-hover:text-slate-200 transition-colors">
                  {key.replace('weight_', '').replace('_', ' ')}
                </span>
                <div className="flex items-center gap-3">
                  <div className="w-28 h-1.5 bg-slate-800 rounded-full overflow-hidden shadow-inner">
                    <div className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all duration-1000 ease-out"
                      style={{ width: `${(val as number) * 100}%` }} />
                  </div>
                  <span className="text-xs font-mono font-medium text-slate-300 w-8 text-right">{((val as number) * 100).toFixed(0)}%</span>
                </div>
              </div>
            ))}
          </div>

          <button onClick={() => onWeightsGenerated(result.generated_weights)}
            className="w-full bg-emerald-500/10 border border-emerald-500/50 text-emerald-400 rounded-xl py-2.5 text-sm font-semibold hover:bg-emerald-500 hover:text-white transition-all transform hover:-translate-y-0.5 mt-2 shadow-lg hover:shadow-emerald-500/20">
            Apply Custom Profile
          </button>
        </div>
      )}
    </div>
  );
}
