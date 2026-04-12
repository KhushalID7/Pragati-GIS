import { useState } from 'react';
import type { DomainKey } from '../lib/domains.ts';
import type { DomainPageConfig } from '../lib/domainConfig.ts';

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

interface NLQueryAction {
  type: 'set_focus' | 'update_weights';
  lat?: number;
  lng?: number;
  zoom?: number;
  weights?: GeneratedWeights;
}

interface PlannerMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface PlannerResponse {
  planner_message: string;
  actions: NLQueryAction[];
  generated_weights: GeneratedWeights | null;
  latency_ms: number;
}

interface NLQueryChatProps {
  onWeightsGenerated: (weights: GeneratedWeights) => void;
  onAction?: (action: NLQueryAction) => void;
  jwtToken: string;
  activeDomain?: DomainKey;
  domainConfig?: DomainPageConfig;
}

export function NLQueryChat({ onWeightsGenerated, onAction, jwtToken, activeDomain, domainConfig }: NLQueryChatProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NLQueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<PlannerMessage[]>([]);
  const exampleQueries = domainConfig?.nlQueryExamples?.length ? domainConfig.nlQueryExamples : EXAMPLE_QUERIES;

  const pushMessage = (message: PlannerMessage) => {
    setMessages((prev) => [...prev.slice(-7), message]);
  };

  const handleTranslate = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    pushMessage({ role: 'user', content: query.trim() });
    
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/nl-planner`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${jwtToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, domain: activeDomain, history: messages }),
      });
      
      const data: PlannerResponse & { detail?: string } = await res.json();
      if (!res.ok) throw new Error(data.detail ?? 'Translation failed');

      // Process actions (geocoding, focus, etc)
      if (data.actions && onAction) {
        data.actions.forEach(action => onAction(action));
      }

      // Handle weights if generated
      if (data.generated_weights) {
        onWeightsGenerated(data.generated_weights);
        setResult({
          generated_weights: data.generated_weights,
          decay_function: 'inverse',
          competitor_density_cap: 5,
          reasoning: data.planner_message,
          validation_passed: true,
          retried: false,
          latency_ms: data.latency_ms,
        });
      }

      pushMessage({ role: 'assistant', content: data.planner_message });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Translation failed';
      setError(message);
    }
    setLoading(false);
    setQuery('');
  };

  return (
    <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-3xl p-6 shadow-xl transition-all">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-black text-white flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-radar shadow-[0_0_10px_rgba(74,222,128,0.5)]"></div>
          AI SITE PLANNER
        </h2>
        <span className="text-[10px] bg-green-500/10 border border-green-500/20 text-green-400 rounded-full px-3 py-1 tracking-[0.2em] uppercase font-black">
          Domain-Aware
        </span>
      </div>

      {messages.length > 0 && (
        <div className="mb-4 max-h-48 overflow-y-auto space-y-3 rounded-2xl border border-white/5 bg-black/40 p-4 custom-scrollbar">
          {messages.map((message, idx) => (
            <div key={`${message.role}-${idx}`} className={`text-[11px] font-bold ${message.role === 'assistant' ? 'text-green-300' : 'text-slate-400'}`}>
              <span className="text-[9px] uppercase tracking-[0.2em] opacity-40 block mb-1">{message.role}</span>
              <p className="leading-relaxed">{message.content}</p>
            </div>
          ))}
        </div>
      )}

      <textarea 
        value={query} 
        onChange={e => setQuery(e.target.value)}
        placeholder="Strategy query (e.g. 'Optimize for footfall and highway access')..."
        className="w-full bg-black/40 border border-white/5 text-slate-200 placeholder-slate-600 rounded-2xl p-4 text-xs font-bold resize-none h-28 focus:outline-none focus:border-green-500/40 transition-all font-sans"
      />

      <div className="flex flex-wrap gap-2 mt-4 mb-5">
        {exampleQueries.map(q => (
          <button key={q} onClick={() => setQuery(q)}
            className="text-[10px] font-bold bg-white/5 border border-white/5 text-slate-400 rounded-lg px-3 py-2 hover:bg-white/10 hover:text-white transition-all">
            {q}
          </button>
        ))}
      </div>

      <button 
        onClick={() => void handleTranslate()} 
        disabled={!query.trim() || loading}
        className="w-full bg-green-500 text-black rounded-2xl py-3.5 text-[11px] font-black uppercase tracking-[0.2em] shadow-lg shadow-green-500/20 disabled:opacity-40 hover:bg-green-400 transition-all active:scale-[0.98]"
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-3.5 w-3.5 text-black" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Analyzing GIS Knowledge...
          </div>
        ) : 'Consult AI Analyst'}
      </button>

      {error && <p className="text-[10px] font-black uppercase tracking-widest text-red-500 mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl">{error}</p>}

      {result && (
        <div className="mt-6 space-y-5 animate-nav-slide">
          <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-5">
            <p className="text-[10px] font-black text-green-400 mb-3 flex items-center gap-2 uppercase tracking-[0.2em]">
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/></svg>
              AI Analyst Insights
            </p>
            <p className="text-[11px] font-bold text-green-100/80 leading-relaxed italic">"{result.reasoning}"</p>
          </div>

          {result.generated_weights && (
            <div className="space-y-4 bg-black/40 rounded-2xl p-5 border border-white/5">
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-500 mb-2">Updated Analysis Matrix</p>
              {Object.entries(result.generated_weights).map(([key, val]) => (
                <div key={key} className="space-y-2 group">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-slate-200 transition-colors">
                      {key.replace('weight_', '').replace('_', ' ')}
                    </span>
                    <span className="text-[10px] font-black text-green-400">{((val as number) * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500 transition-all duration-1000 ease-out shadow-[0_0_8px_rgba(74,222,128,0.4)]"
                      style={{ width: `${(val as number) * 100}%` }} 
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
