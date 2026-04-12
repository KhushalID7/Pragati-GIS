import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

export interface UserMapMarker {
  id: string;
  title: string;
  latitude: number;
  longitude: number;
  isRegistered: boolean;
}

interface UserMapCanvasProps {
  markers: UserMapMarker[];
  currentLocation: [number, number] | null;
  focusCoords?: [number, number] | null;
}

export function UserMapCanvas({ markers, currentLocation, focusCoords }: UserMapCanvasProps) {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markerRefs = useRef<maplibregl.Marker[]>([]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: `https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json?api_key=${import.meta.env.VITE_STADIA_MAPS_KEY}`,
      center: [Number(import.meta.env.VITE_DEFAULT_CENTER_LNG), Number(import.meta.env.VITE_DEFAULT_CENTER_LAT)],
      zoom: Number(import.meta.env.VITE_DEFAULT_ZOOM),
    });

    mapRef.current = map;
    return () => {
      markerRefs.current.forEach((marker) => marker.remove());
      markerRefs.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    markerRefs.current.forEach((marker) => marker.remove());
    markerRefs.current = [];

    const map = mapRef.current;
    if (!map) return;

    if (currentLocation) {
      const current = new maplibregl.Marker({ color: '#4ade80' })
        .setLngLat([currentLocation[1], currentLocation[0]])
        .setPopup(new maplibregl.Popup({ offset: 16 }).setText('Your current location'))
        .addTo(map);
      markerRefs.current.push(current);
      map.flyTo({ center: [currentLocation[1], currentLocation[0]], zoom: 14, essential: true });
    }

    markers.forEach((item) => {
      const color = item.isRegistered ? '#4ade80' : '#f59e0b';
      const marker = new maplibregl.Marker({ color })
        .setLngLat([item.longitude, item.latitude])
        .setPopup(
          new maplibregl.Popup({ offset: 16 }).setHTML(
            `<div><strong>${item.title}</strong><br/><small>${item.isRegistered ? 'Registered local business' : 'Nearby place'}</small></div>`,
          ),
        )
        .addTo(map);
      markerRefs.current.push(marker);
    });
  }, [markers, currentLocation]);

  // Handle programmatic focus (AI Search)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCoords) return;

    // Add a pulsing AI marker for the focus point
    const aiMarker = new maplibregl.Marker({ color: '#4ade80', scale: 1.2 })
      .setLngLat([focusCoords[1], focusCoords[0]])
      .setPopup(new maplibregl.Popup({ offset: 16 }).setText('AI Identified Location'))
      .addTo(map);
    
    markerRefs.current.push(aiMarker);

    map.flyTo({
      center: [focusCoords[1], focusCoords[0]],
      zoom: 16,
      essential: true,
      speed: 1.2,
      curve: 1.4
    });

    return () => {
      aiMarker.remove();
    };
  }, [focusCoords]);

  return <div ref={containerRef} className="h-full w-full rounded-2xl border-none" />;
}
