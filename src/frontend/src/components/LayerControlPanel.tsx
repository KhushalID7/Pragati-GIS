const MAP_LAYERS = [
  { id: 'demographic', label: 'Demographics Topology' },
  { id: 'transport', label: 'Transport Arteries' },
  { id: 'poi', label: 'Commercial POI Clusters' },
  { id: 'land_use', label: 'Zoning & Parcels' },
  { id: 'environmental', label: 'Environmental Risks' },
];

interface LayerControlPanelProps {
  activeLayers: string[];
  setActiveLayers: (layers: string[]) => void;
  h3OverlayEnabled: boolean;
  setH3OverlayEnabled: (enabled: boolean) => void;
  h3OpacityPct: number;
  setH3OpacityPct: (opacity: number) => void;
}

export function LayerControlPanel({ 
  activeLayers, setActiveLayers, 
  h3OverlayEnabled, setH3OverlayEnabled,
  h3OpacityPct, setH3OpacityPct
}: LayerControlPanelProps) {

  const toggleLayer = (layerId: string) => {
    setActiveLayers(activeLayers.includes(layerId)
      ? activeLayers.filter(id => id !== layerId)
      : [...activeLayers, layerId]
    );
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-5 shadow-xl">
      <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
        <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" /></svg>
        Data Overlays
      </h2>
      
      <div className="space-y-3">
        {MAP_LAYERS.map(layer => {
          const isActive = activeLayers.includes(layer.id);
          return (
            <label key={layer.id} className="flex items-center justify-between cursor-pointer group">
              <span className={`text-sm font-medium transition-colors ${isActive ? 'text-blue-300' : 'text-slate-400 group-hover:text-slate-200'}`}>
                {layer.label}
              </span>
              <div className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 focus:ring-offset-slate-900 ${isActive ? 'bg-blue-600' : 'bg-slate-700'}`}>
                <input 
                  type="checkbox" 
                  checked={isActive}
                  onChange={() => toggleLayer(layer.id)} 
                  className="sr-only" 
                />
                <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isActive ? 'translate-x-2' : '-translate-x-2'}`} />
              </div>
            </label>
          )
        })}
      </div>

      <div className="mt-5 pt-5 border-t border-slate-700/50">
        <label className="flex items-center justify-between cursor-pointer mb-3">
          <span className={`text-sm font-semibold transition-colors ${h3OverlayEnabled ? 'text-emerald-400' : 'text-slate-300'}`}>
            Raw H3 Matrix
          </span>
          <div className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 ease-in-out ${h3OverlayEnabled ? 'bg-emerald-600' : 'bg-slate-700'}`}>
            <input 
              type="checkbox" 
              checked={h3OverlayEnabled}
              onChange={(e) => setH3OverlayEnabled(e.target.checked)} 
              className="sr-only" 
            />
            <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${h3OverlayEnabled ? 'translate-x-2' : '-translate-x-2'}`} />
          </div>
        </label>
        
        {h3OverlayEnabled && (
          <div className="px-1 animate-in fade-in slide-in-from-top-2">
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs text-slate-400">Opacity Rendering</label>
              <span className="text-xs font-mono text-emerald-400">{h3OpacityPct}%</span>
            </div>
            <input 
              type="range" min={10} max={100} value={h3OpacityPct}
              onChange={e => setH3OpacityPct(Number(e.target.value))}
              className="w-full accent-emerald-500 bg-slate-700 h-1.5 rounded-lg appearance-none cursor-pointer" 
            />
          </div>
        )}
      </div>
    </div>
  );
}
