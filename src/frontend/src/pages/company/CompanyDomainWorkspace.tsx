import { useState, useEffect } from 'react';
import { LogOut, History } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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

  const [searchParams] = useSearchParams();
  
  useEffect(() => {
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    if (lat && lng) {
      setClickedCoords([parseFloat(lat), parseFloat(lng)]);
    }
  }, [searchParams]);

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
    <div className="h-screen w-screen flex flex-col md:flex-row bg-slate-950 overflow-hidden text-slate-200 font-sans selection:bg-green-500/30">
      <div className="w-full md:w-[420px] flex-shrink-0 flex flex-col h-full overflow-y-auto z-10 
                      bg-slate-900/60 backdrop-blur-2xl border-r border-white/5 p-6 space-y-6 shadow-2xl">
        
        {/* Header Block */}
        <div className="flex bg-slate-800/20 border border-white/5 rounded-3xl p-2 items-center gap-4 group hover:border-white/10 transition-all shadow-2xl">
          <div className="w-14 h-14 bg-[#4ade80] rounded-[1.25rem] flex items-center justify-center text-black font-black text-xl shrink-0 shadow-[0_0_30px_rgba(74,222,128,0.15)] group-hover:scale-105 transition-transform duration-500">
            PG
          </div>
          
          <div className="flex-grow min-w-0 py-1">
            <h1 className="text-[9px] font-black tracking-[0.4em] text-slate-500 uppercase truncate mb-1">Grid Intelligence</h1>
            <p className="text-[11px] font-black text-white uppercase tracking-wider leading-tight pr-2">
              {resolvedConfig.heroSubtitle}
            </p>
          </div>

          <div className="pr-2">
            <button
              onClick={() => signOut()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/5 border border-white/5 hover:border-red-500/30 hover:bg-red-500/5 hover:text-red-400 text-slate-300 transition-all font-black text-[10px] uppercase tracking-[0.1em] shrink-0"
            >
              <LogOut size={14} />
              <span className="hidden xl:inline">Sign out</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-3xl p-5 space-y-4 shadow-sm group">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase font-black tracking-[0.2em] text-slate-500">Workspace</p>
            <Link className="text-[10px] font-bold text-green-400 hover:text-green-300 transition-colors uppercase tracking-widest" to="/company/home">Change Sector →</Link>
          </div>
          <div className="flex bg-white/5 rounded-2xl p-1 gap-1">
             <button className="flex-1 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-green-500/20 text-green-400 border border-green-500/30">
               Live Map
             </button>
             <Link 
               to="/company/past-searches"
               className="flex-1 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:bg-white/5 hover:text-slate-300 transition-all text-center flex items-center justify-center gap-2"
             >
               <History size={12} />
               Past Searches
             </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {DOMAIN_KEYS.map((key) => (
              <button
                key={key}
                onClick={() => navigate(`/company/domain/${key}`)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider border transition-all ${activeDomain === key ? 'bg-green-500/20 border-green-500 text-green-300 shadow-[0_0_15px_rgba(74,222,128,0.15)]' : 'border-white/5 text-slate-400 hover:border-white/20'}`}
              >
                {DOMAIN_LABELS[key]}
              </button>
            ))}
          </div>
          <div className="pt-2">
            <p className="text-xs text-slate-400 leading-relaxed font-medium italic opacity-80">"{resolvedConfig.summaryText}"</p>
          </div>
          <button
            onClick={() => void loadCompanyFeedSummary()}
            className="w-full text-[10px] font-black uppercase tracking-widest px-3 py-2.5 rounded-xl bg-white/5 border border-white/5 text-slate-300 hover:bg-white/10 hover:border-white/10 transition-all"
          >
            Refresh data feed
          </button>
          {feedSummary && (
            <div className="flex items-center gap-4 pt-1">
               <div className="flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                 <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{feedSummary.tickets} Tickets</span>
               </div>
               <div className="flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                 <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{feedSummary.listings} Listings</span>
               </div>
            </div>
          )}
        </div>

        <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-3xl p-5 space-y-4 shadow-sm">
          <p className="text-[10px] uppercase font-black tracking-[0.2em] text-slate-500">Domain Playbook</p>
          <div className="space-y-4">
            <div>
              <p className="text-[11px] font-black uppercase tracking-widest text-slate-200 mb-2.5 bg-green-500/10 px-2 py-1 rounded inline-block">Top Priorities</p>
              <ul className="space-y-2">
                {resolvedConfig.priorities.map((item) => (
                  <li key={item} className="text-xs text-slate-400 leading-relaxed flex items-start gap-2">
                    <span className="text-green-500 mt-1">▹</span> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-widest text-slate-200 mb-2.5 bg-blue-500/10 px-2 py-1 rounded inline-block">Strategy Checklist</p>
              <ul className="space-y-2">
                {resolvedConfig.preDeploymentChecklist.map((item) => (
                  <li key={item} className="text-xs text-slate-400 leading-relaxed flex items-start gap-2">
                    <span className="text-blue-500 mt-1">▹</span> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <NLQueryChat
          jwtToken={jwtToken}
          onWeightsGenerated={setWeights}
          onAction={(action) => {
            if (action.type === 'set_focus' && action.lat && action.lng) {
              setClickedCoords([action.lat, action.lng]);
            }
          }}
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
