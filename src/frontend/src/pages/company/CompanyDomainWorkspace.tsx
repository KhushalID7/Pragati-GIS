import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { MapCanvas } from '../../components/MapCanvas';
import { LayerControlPanel } from '../../components/LayerControlPanel';
import { DiscoveryPanel } from '../../components/DiscoveryPanel';
import { AnalysisPanel } from '../../components/AnalysisPanel';
import { NLQueryChat } from '../../components/NLQueryChat';
import type { GeneratedWeights } from '../../components/NLQueryChat';
import { useAuth } from '../../contexts/AuthContext';
import { DOMAIN_KEYS, DOMAIN_LABELS, type DomainKey } from '../../lib/domains';
import { DOMAIN_CONFIGS, type DomainPageConfig } from '../../lib/domainConfig';

const DEFAULT_WEIGHTS: GeneratedWeights = {
  weight_demographic: 0.20,
  weight_transport: 0.20,
  weight_poi: 0.20,
  weight_land_use: 0.20,
  weight_environmental: 0.20,
};

interface CompanyDomainWorkspaceProps {
  activeDomain: DomainKey;
  domainConfig?: DomainPageConfig;
}

export function CompanyDomainWorkspace({ activeDomain, domainConfig }: CompanyDomainWorkspaceProps) {
  const navigate = useNavigate();
  const resolvedConfig = domainConfig ?? DOMAIN_CONFIGS[activeDomain];

  const [activeLayers, setActiveLayers] = useState<string[]>([]);
  const [clickedCoords, setClickedCoords] = useState<[number, number] | null>(null);
  const [discoveryGeoJSON, setDiscoveryGeoJSON] = useState<GeoJSON.FeatureCollection | null>(null);
  const [h3OverlayEnabled, setH3OverlayEnabled] = useState(false);
  const [h3OpacityPct, setH3OpacityPct] = useState(60);
  const [weights, setWeights] = useState<GeneratedWeights>(DEFAULT_WEIGHTS);
  const [feedSummary, setFeedSummary] = useState<{ tickets: number; listings: number } | null>(null);
  const [catchmentPolygons, setCatchmentPolygons] = useState<any[]>([]);

  const { session, signOut } = useAuth();
  const jwtToken = session?.access_token || '';

  const loadCompanyFeedSummary = async () => {
    if (!jwtToken) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/community/tickets/company-feed?limit=25`, {
        headers: {
          Authorization: `Bearer ${jwtToken}`,
        },
      });
      if (!res.ok) return;
      const data = await res.json();
      setFeedSummary({
        tickets: Array.isArray(data.tickets) ? data.tickets.length : 0,
        listings: Array.isArray(data.listings) ? data.listings.length : 0,
      });
    } catch {
      setFeedSummary(null);
    }
  };

  const handleDiscoveryResult = (geojson: GeoJSON.FeatureCollection) => {
    setDiscoveryGeoJSON(geojson);
  };

  return (
    <div className="h-screen w-screen flex flex-col md:flex-row bg-slate-950 overflow-hidden text-slate-200 font-sans selection:bg-purple-500/30">
      <div className="w-full md:w-[420px] flex-shrink-0 flex flex-col h-full overflow-y-auto z-10 bg-slate-900/60 backdrop-blur-2xl border-r border-white/5 p-5 space-y-6 shadow-2xl">
        <div className="flex bg-slate-800/40 rounded-2xl p-4 border border-white/5 items-center justify-between gap-3 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

          <div className="flex items-center gap-3 min-w-0 relative z-10">
            <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-2.5 rounded-xl text-white font-black text-xl shadow-lg shadow-blue-500/20 shrink-0">
              PG
            </div>
            <div className="flex flex-col min-w-0 pb-1">
              <h1 className="text-xl font-bold tracking-tight text-white drop-shadow-sm truncate leading-none">{resolvedConfig.heroTitle}</h1>
              <p className="text-[11px] font-medium text-slate-400 capitalize tracking-wide mt-1 whitespace-normal leading-relaxed">
                {resolvedConfig.heroSubtitle}
              </p>
            </div>
          </div>

          <button
            onClick={() => signOut()}
            className="shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-700/50 hover:bg-red-500/20 border border-slate-600 hover:border-red-500/50 text-slate-300 hover:text-red-400 transition-all font-bold text-xs group/logout shadow-sm relative z-10 cursor-pointer"
            title="Log Out"
          >
            <LogOut className="w-4 h-4 group-hover/logout:-translate-x-0.5 transition-transform" />
            <span>Sign out</span>
          </button>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-3 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-slate-500">Company navigation</p>
            <Link className="text-xs text-blue-300 hover:text-blue-200" to="/company/home">Back to home</Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {DOMAIN_KEYS.map((key) => (
              <button
                key={key}
                onClick={() => navigate(`/company/domain/${key}`)}
                className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${activeDomain === key ? 'bg-blue-600/20 border-blue-500 text-blue-200' : 'border-slate-700 text-slate-300 hover:border-blue-500/50'}`}
              >
                {DOMAIN_LABELS[key]}
              </button>
            ))}
          </div>
          <p className="text-sm text-slate-300">
            Active domain: <span className="font-semibold text-white">{DOMAIN_LABELS[activeDomain]}</span>
          </p>
          <p className="text-xs text-slate-400 leading-relaxed">{resolvedConfig.summaryText}</p>
          <button
            onClick={() => void loadCompanyFeedSummary()}
            className="w-full text-xs px-3 py-2 rounded-lg border border-slate-700 text-slate-300 hover:border-indigo-500/60"
          >
            Refresh ground-truth feed summary
          </button>
          {feedSummary && (
            <p className="text-xs text-slate-400">
              Community feed: <span className="text-slate-200">{feedSummary.tickets}</span> tickets,{' '}
              <span className="text-slate-200">{feedSummary.listings}</span> listings
            </p>
          )}
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-3 space-y-3">
          <p className="text-xs uppercase tracking-wider text-slate-500">Domain playbook</p>
          <div>
            <p className="text-xs font-semibold text-slate-200 mb-2">Top priorities</p>
            <ul className="space-y-1.5">
              {resolvedConfig.priorities.map((item) => (
                <li key={item} className="text-xs text-slate-300 leading-relaxed">• {item}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-200 mb-2">Pre-deployment checklist</p>
            <ul className="space-y-1.5">
              {resolvedConfig.preDeploymentChecklist.map((item) => (
                <li key={item} className="text-xs text-slate-300 leading-relaxed">• {item}</li>
              ))}
            </ul>
          </div>
        </div>

        <NLQueryChat
          jwtToken={jwtToken}
          onWeightsGenerated={setWeights}
          activeDomain={activeDomain}
          domainConfig={resolvedConfig}
        />

        <DiscoveryPanel
          jwtToken={jwtToken}
          anchorCoords={clickedCoords}
          onDiscoveryResult={handleDiscoveryResult}
          weights={weights}
          activeDomain={activeDomain}
          domainConfig={resolvedConfig}
        />

        <AnalysisPanel 
          jwtToken={jwtToken} 
          clickedCoords={clickedCoords} 
          weights={weights} 
          activeDomain={activeDomain} 
          onCatchmentUpdate={setCatchmentPolygons}
        />

        <LayerControlPanel
          activeLayers={activeLayers}
          setActiveLayers={setActiveLayers}
          h3OverlayEnabled={h3OverlayEnabled}
          setH3OverlayEnabled={setH3OverlayEnabled}
          h3OpacityPct={h3OpacityPct}
          setH3OpacityPct={setH3OpacityPct}
        />
      </div>

      <div className="flex-grow w-full relative h-[50vh] md:h-auto bg-slate-900">
        <MapCanvas
          activeLayers={activeLayers}
          onSiteClick={setClickedCoords}
          clickedCoords={clickedCoords}
          discoveryGeoJSON={discoveryGeoJSON}
          catchmentPolygons={catchmentPolygons}
          h3OverlayEnabled={h3OverlayEnabled}
          h3OpacityPct={h3OpacityPct}
        />

        {clickedCoords && (
          <div className="absolute bottom-6 left-6 bg-slate-900/80 backdrop-blur-md px-4 py-2 rounded-xl shadow-xl border border-white/10 text-xs text-slate-300 font-mono z-10 transition-all">
            {clickedCoords[0].toFixed(5)}<span className="text-slate-500">,</span> {clickedCoords[1].toFixed(5)}
          </div>
        )}
      </div>
    </div>
  );
}
