import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { MapCanvas } from '../../components/MapCanvas.tsx';
import { LayerControlPanel } from '../../components/LayerControlPanel.tsx';
import { DiscoveryPanel } from '../../components/DiscoveryPanel.tsx';
import { AnalysisPanel } from '../../components/AnalysisPanel.tsx';
import { NLQueryChat } from '../../components/NLQueryChat.tsx';
import type { GeneratedWeights } from '../../components/NLQueryChat.tsx';
import { useAuth } from '../../contexts/AuthContext.tsx';

const DEFAULT_WEIGHTS: GeneratedWeights = {
  weight_demographic: 0.20,
  weight_transport: 0.20,
  weight_poi: 0.20,
  weight_land_use: 0.20,
  weight_environmental: 0.20
};

export function CompanyDashboard() {
  const [activeLayers, setActiveLayers] = useState<string[]>([]);
  const [clickedCoords, setClickedCoords] = useState<[number, number] | null>(null);
  const [discoveryGeoJSON, setDiscoveryGeoJSON] = useState<GeoJSON.FeatureCollection | null>(null);
  const [h3OverlayEnabled, setH3OverlayEnabled] = useState(false);
  const [h3OpacityPct, setH3OpacityPct] = useState(60);
  const [weights, setWeights] = useState<GeneratedWeights>(DEFAULT_WEIGHTS);
  
  const { session, signOut } = useAuth();
  const jwtToken = session?.access_token || '';

  const handleDiscoveryResult = (geojson: GeoJSON.FeatureCollection) => {
    setDiscoveryGeoJSON(geojson);
  };

  return (
    <div className="h-screen w-screen flex flex-col md:flex-row bg-slate-950 overflow-hidden text-slate-200 font-sans selection:bg-purple-500/30">
      {/* Sidebar Panel - Glassmorphism UI */}
      <div className="w-full md:w-[420px] flex-shrink-0 flex flex-col h-full overflow-y-auto z-10 
                      bg-slate-900/60 backdrop-blur-2xl border-r border-white/5 p-5 space-y-6 shadow-2xl">
        
          {/* Header Block */}
          <div className="flex bg-slate-800/40 rounded-2xl p-4 border border-white/5 items-center justify-between gap-3 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
            
            <div className="flex items-center gap-3 min-w-0 relative z-10">
              <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-2.5 rounded-xl text-white font-black text-xl shadow-lg shadow-blue-500/20 shrink-0">
                PG
              </div>
              <div className="flex flex-col min-w-0 pb-1">
                <h1 className="text-xl font-bold tracking-tight text-white drop-shadow-sm truncate leading-none">Pragati GIS</h1>
                <p className="text-[11px] font-medium text-slate-400 capitalize tracking-wide mt-1 whitespace-normal leading-relaxed">
                  Spatial site intelligence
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

        <NLQueryChat 
          jwtToken={jwtToken}
          onWeightsGenerated={setWeights} 
        />
        
        <DiscoveryPanel 
          jwtToken={jwtToken}
          anchorCoords={clickedCoords} 
          onDiscoveryResult={handleDiscoveryResult} 
        />
        
        <AnalysisPanel 
          jwtToken={jwtToken}
          clickedCoords={clickedCoords}
          weights={weights}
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

      {/* Main Map Area */}
      <div className="flex-grow w-full relative h-[50vh] md:h-auto bg-slate-900">
        <MapCanvas
          activeLayers={activeLayers}
          onSiteClick={setClickedCoords}
          clickedCoords={clickedCoords}
          discoveryGeoJSON={discoveryGeoJSON}
          h3OverlayEnabled={h3OverlayEnabled}
          h3OpacityPct={h3OpacityPct}
        />
        
        {/* Coordination Indicator */}
        {clickedCoords && (
          <div className="absolute bottom-6 left-6 bg-slate-900/80 backdrop-blur-md px-4 py-2 rounded-xl shadow-xl border border-white/10 text-xs text-slate-300 font-mono z-10 transition-all">
            {clickedCoords[0].toFixed(5)}<span className="text-slate-500">,</span> {clickedCoords[1].toFixed(5)}
          </div>
        )}
      </div>
    </div>
  );
}
