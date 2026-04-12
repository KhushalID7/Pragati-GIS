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
    <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-3xl p-6 shadow-xl space-y-6">
      <h2 className="text-base font-black text-white flex items-center gap-3 mb-2">
        <div className="p-2 bg-green-500/10 rounded-xl text-green-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" /></svg>
        </div>
        DATA OVERLAYS
      </h2>
      
      <div className="space-y-4">
        {MAP_LAYERS.map(layer => {
          const isActive = activeLayers.includes(layer.id);
          return (
            <label key={layer.id} className="flex items-center justify-between cursor-pointer group">
              <span className={`text-[11px] font-black uppercase tracking-widest transition-colors ${isActive ? 'text-green-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
                {layer.label}
              </span>
              <div 
                onClick={() => toggleLayer(layer.id)}
                className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-300 ease-in-out focus:outline-none ${isActive ? 'bg-green-500 shadow-[0_0_12px_rgba(34,197,94,0.3)]' : 'bg-white/10'}`}
              >
                <span className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-white transition duration-300 ease-in-out ${isActive ? 'translate-x-2' : '-translate-x-2'}`} />
              </div>
            </label>
          )
        })}
      </div>

      <div className="mt-8 pt-6 border-t border-white/5 space-y-5">
        <label className="flex items-center justify-between cursor-pointer">
          <span className={`text-[11px] font-black uppercase tracking-widest transition-colors ${h3OverlayEnabled ? 'text-green-400' : 'text-slate-400'}`}>
            RAW H3 MATRIX
          </span>
          <div 
            onClick={() => setH3OverlayEnabled(!h3OverlayEnabled)}
            className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-300 ease-in-out ${h3OverlayEnabled ? 'bg-green-500 shadow-[0_0_12px_rgba(34,197,94,0.3)]' : 'bg-white/10'}`}
          >
            <span className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-white transition duration-300 ease-in-out ${h3OverlayEnabled ? 'translate-x-2' : '-translate-x-2'}`} />
          </div>
        </label>
        
        {h3OverlayEnabled && (
          <div className="space-y-3 animate-nav-slide">
            <div className="flex justify-between items-center px-1">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 leading-none">Matrix Density</label>
              <span className="text-[10px] font-black text-green-400 font-mono tracking-widest">{h3OpacityPct}%</span>
            </div>
            <input 
              type="range" min={10} max={100} value={h3OpacityPct}
              onChange={e => setH3OpacityPct(Number(e.target.value))}
              className="w-full accent-green-500 bg-white/5 h-1 rounded-full appearance-none cursor-pointer" 
            />
          </div>
        )}
      </div>
    </div>
  );
}
