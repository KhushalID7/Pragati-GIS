import { useRef, useEffect } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapCanvasProps {
  activeLayers: string[];
  onSiteClick: (coords: [number, number]) => void;
  clickedCoords?: [number, number] | null;
  discoveryGeoJSON?: GeoJSON.FeatureCollection | null;
  catchmentPolygons?: any[] | null;
  h3OverlayEnabled: boolean;
  h3OpacityPct: number;
}

export function MapCanvas({ 
  activeLayers, 
  onSiteClick, 
  clickedCoords, 
  discoveryGeoJSON, 
  catchmentPolygons,
  h3OverlayEnabled, 
  h3OpacityPct 
}: MapCanvasProps) {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    
    // Initialize standard MapLibre GL map
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: `https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json?api_key=${import.meta.env.VITE_STADIA_MAPS_KEY}`,
      center: [Number(import.meta.env.VITE_DEFAULT_CENTER_LNG), Number(import.meta.env.VITE_DEFAULT_CENTER_LAT)],
      zoom: Number(import.meta.env.VITE_DEFAULT_ZOOM),
    });
    
    mapRef.current = map;
    
    map.on('click', (e) => onSiteClick([e.lngLat.lat, e.lngLat.lng]));
    
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [onSiteClick]);

  // Handle marker updates
  useEffect(() => {
    if (!mapRef.current) return;
    
    if (clickedCoords) {
      if (!markerRef.current) {
        markerRef.current = new maplibregl.Marker({ color: '#10b981' })
          .setLngLat([clickedCoords[1], clickedCoords[0]])
          .addTo(mapRef.current);
      } else {
        markerRef.current.setLngLat([clickedCoords[1], clickedCoords[0]]);
      }
      
      // Fly to the new location
      mapRef.current.flyTo({
        center: [clickedCoords[1], clickedCoords[0]],
        zoom: 14,
        essential: true
      });
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
  }, [clickedCoords]);

  // Add/remove vector tile sources based on activeLayers prop
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    
    const updateLayers = () => {
      activeLayers.forEach((layerType) => {
        const sourceId = `source-${layerType}`;
        if (!map.getSource(sourceId)) {
          map.addSource(sourceId, {
            type: 'vector',
            tiles: [`${import.meta.env.VITE_API_BASE_URL}/vector-tiles/{z}/{x}/{y}?layer=${layerType}`],
          });
          if (layerType === 'poi') {
            map.addLayer({ id: `layer-${layerType}`, type: 'circle', source: sourceId, 'source-layer': layerType });
          } else {
            map.addLayer({ id: `layer-${layerType}`, type: 'fill', source: sourceId, 'source-layer': layerType });
          }
        }
      });
    };

    if (map.isStyleLoaded()) {
      updateLayers();
    } else {
      map.on('style.load', updateLayers);
    }
    
    return () => {
      map.off('style.load', updateLayers);
    }
  }, [activeLayers]);

  // Render Catchment Isochrones
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const renderCatchment = () => {
      const geojson: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: (catchmentPolygons || []).map(cp => ({
          type: 'Feature',
          properties: { minutes: cp.minutes },
          geometry: cp.geometry
        }))
      };

      if (map.getSource('catchment-source')) {
        (map.getSource('catchment-source') as maplibregl.GeoJSONSource).setData(geojson);
      } else {
        map.addSource('catchment-source', { type: 'geojson', data: geojson });
        map.addLayer({
          id: 'catchment-layer',
          type: 'fill',
          source: 'catchment-source',
          paint: {
            'fill-color': [
              'match', ['get', 'minutes'],
              10, '#059669', // 10m - Emerald 600
              20, '#10b981', // 20m - Emerald 500
              30, '#34d399', // 30m - Emerald 400
              '#1e293b'     // Fallback - Slate 800
            ],
            'fill-opacity': 0.25,
            'fill-outline-color': '#4ade80'
          }
        }, map.getLayer('discovery-fill') ? 'discovery-fill' : undefined);
      }
    };

    if (map.isStyleLoaded()) {
      renderCatchment();
    } else {
      map.on('style.load', renderCatchment);
    }
  }, [catchmentPolygons]);

  // Render discovery GeoJSON overlay when discoveryGeoJSON changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const renderDiscovery = () => {
      if (map.getSource('discovery-hexes')) {
        (map.getSource('discovery-hexes') as maplibregl.GeoJSONSource).setData(
          discoveryGeoJSON ?? { type: 'FeatureCollection', features: [] }
        );
        // Ensure paint properties are updated for opacity
        if (map.getLayer('discovery-fill')) {
          map.setPaintProperty('discovery-fill', 'fill-opacity', h3OpacityPct / 100);
        }
      } else if (discoveryGeoJSON) {
        map.addSource('discovery-hexes', { type: 'geojson', data: discoveryGeoJSON });
        
        // Fill Layer with Full Spectrum Calibrated Palette
        map.addLayer({
          id: 'discovery-fill',
          type: 'fill',
          source: 'discovery-hexes',
          paint: {
            'fill-color': [
              'interpolate', ['linear'],
              ['get', 'composite_score'],
              0,   '#334155',   // Reject: Slate 700 (Low contrast)
              45,  '#fbbf24',   // Marginal: Amber 400
              75,  '#4ade80',   // Good: Emerald 400
              90,  '#059669',   // Prime: Emerald 600
            ],
            'fill-opacity': h3OpacityPct / 100,
          },
        });

        // Stroke Layer for Optimal Targets (Matches Bold Border in Image)
        map.addLayer({
          id: 'discovery-stroke',
          type: 'line',
          source: 'discovery-hexes',
          filter: ['==', ['get', 'optimal_selection'], true],
          paint: {
            'line-color': '#4ade80', // Luminous Emerald
            'line-width': 3,
            'line-opacity': 0.9,
            'line-blur': 1
          },
        });
      }
    };

    if (map.isStyleLoaded()) {
      renderDiscovery();
    } else {
      map.on('style.load', renderDiscovery);
    }
  }, [discoveryGeoJSON, h3OpacityPct]);

  // H3 hotspot overlay (pre-computed)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    
    const updateH3 = () => {
      if (h3OverlayEnabled && !map.getSource('h3-hotspots')) {
        map.addSource('h3-hotspots', {
          type: 'vector',
          tiles: [`${import.meta.env.VITE_API_BASE_URL}/vector-tiles/{z}/{x}/{y}?layer=h3_hotspots`],
        });
        map.addLayer({
          id: 'h3-fill',
          type: 'fill',
          source: 'h3-hotspots',
          'source-layer': 'h3_hotspots',
          paint: {
            'fill-color': [
              'interpolate', ['linear'], ['get', 'composite_score'],
              0, '#ef4444', 50, '#fbbf24', 70, '#10b981'
            ],
            'fill-opacity': h3OpacityPct / 100,
          },
        });
      } else if (!h3OverlayEnabled && map.getLayer('h3-fill')) {
        map.removeLayer('h3-fill');
        map.removeSource('h3-hotspots');
      } else if (h3OverlayEnabled && map.getLayer('h3-fill')) {
        // Just update opacity if it exists
        map.setPaintProperty('h3-fill', 'fill-opacity', h3OpacityPct / 100);
      }
    };

    if (map.isStyleLoaded()) {
      updateH3();
    } else {
      map.on('style.load', updateH3);
    }
    
    return () => {
      map.off('style.load', updateH3);
    }
  }, [h3OverlayEnabled, h3OpacityPct]);

  return <div ref={containerRef} data-testid="map-canvas" className="w-full h-full" />;
}
