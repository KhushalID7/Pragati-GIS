import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, MapPin, Search } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { UserMapCanvas, type UserMapMarker } from '../../components/UserMapCanvas.tsx';

interface SearchResultItem {
  id: string;
  title: string;
  category: string | null;
  address_text: string | null;
  latitude: number | null;
  longitude: number | null;
  is_registered: boolean;
}

interface ContributorItem {
  user_id: string;
  listings_count: number;
  tickets_count: number;
  contribution_score: number;
}

export function UserMapPage() {
  const { session, signOut } = useAuth();
  const jwtToken = session?.access_token || '';

  const [currentLocation, setCurrentLocation] = useState<[number, number] | null>(null);
  const [consentStatus, setConsentStatus] = useState<string>('Not shared');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [contributors, setContributors] = useState<ContributorItem[]>([]);
  const [businessName, setBusinessName] = useState('');
  const [businessCategory, setBusinessCategory] = useState('');
  const [description, setDescription] = useState('');
  const [formMessage, setFormMessage] = useState<string | null>(null);

  const markers = useMemo<UserMapMarker[]>(
    () => results
      .filter((item) => item.latitude != null && item.longitude != null)
      .map((item) => ({
        id: item.id,
        title: item.title,
        latitude: Number(item.latitude),
        longitude: Number(item.longitude),
        isRegistered: Boolean(item.is_registered),
      })),
    [results],
  );

  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  const sendConsent = async (granted: boolean, latitude?: number, longitude?: number, accuracy?: number) => {
    await fetch(`${baseUrl}/community/location-consent`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${jwtToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        consent_granted: granted,
        latitude,
        longitude,
        accuracy_m: accuracy,
      }),
    });
  };

  const askLocation = () => {
    if (!navigator.geolocation) {
      setConsentStatus('Geolocation not supported in browser');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCurrentLocation([lat, lng]);
        setConsentStatus('Location shared');
        await sendConsent(true, lat, lng, pos.coords.accuracy);
      },
      async () => {
        setConsentStatus('Location denied');
        await sendConsent(false);
      },
      { enableHighAccuracy: true, timeout: 9000 },
    );
  };

  const loadTopContributors = async () => {
    const res = await fetch(`${baseUrl}/community/top-contributors?limit=5`, {
      headers: { Authorization: `Bearer ${jwtToken}` },
    });
    const data = await res.json();
    setContributors(data.contributors || []);
  };

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    const params = new URLSearchParams({ q: query.trim(), limit: '20' });
    if (currentLocation) {
      params.set('latitude', currentLocation[0].toString());
      params.set('longitude', currentLocation[1].toString());
    }

    const res = await fetch(`${baseUrl}/community/listings/search?${params.toString()}`, {
      headers: { Authorization: `Bearer ${jwtToken}` },
    });
    const data = await res.json();
    setResults(data.results || []);
    await loadTopContributors();
  };

  const handleCreateListing = async (e: FormEvent) => {
    e.preventDefault();
    setFormMessage(null);
    const res = await fetch(`${baseUrl}/community/listings`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${jwtToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        business_name: businessName,
        business_category: businessCategory || null,
        description: description || null,
        latitude: currentLocation?.[0] ?? null,
        longitude: currentLocation?.[1] ?? null,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      setFormMessage(data.detail || 'Could not create listing');
      return;
    }

    setBusinessName('');
    setBusinessCategory('');
    setDescription('');
    setFormMessage('Business listing submitted successfully');
    await loadTopContributors();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl text-white font-black text-xl">PG</div>
            <div>
              <h1 className="text-xl font-bold text-white">User Map</h1>
              <p className="text-xs text-slate-400">Registered small shops are prioritized in results</p>
            </div>
          </div>

          <nav className="flex items-center gap-2">
            <Link className="px-3 py-2 rounded-lg text-sm border border-slate-700 hover:border-indigo-500/50" to="/user/home">Home</Link>
            <Link className="px-3 py-2 rounded-lg text-sm border border-slate-700 hover:border-indigo-500/50" to="/user/map">Map</Link>
            <Link className="px-3 py-2 rounded-lg text-sm border border-slate-700 hover:border-indigo-500/50" to="/user/tickets">Tickets</Link>
            <button onClick={() => signOut()} className="ml-2 px-3 py-2 rounded-lg text-sm border border-slate-700 hover:border-red-500/50 flex items-center gap-2">
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid xl:grid-cols-[2fr_1fr] gap-6">
        <section className="space-y-4">
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 flex flex-wrap gap-3 items-center">
            <button
              onClick={askLocation}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold flex items-center gap-2"
            >
              <MapPin className="w-4 h-4" /> Share live location
            </button>
            <span className="text-sm text-slate-400">Consent status: <span className="text-slate-200">{consentStatus}</span></span>
          </div>

          <form onSubmit={handleSearch} className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search local shop, street food, flea market"
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold flex items-center gap-2">
              <Search className="w-4 h-4" /> Search
            </button>
          </form>

          <UserMapCanvas markers={markers} currentLocation={currentLocation} />

          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4">
            <h2 className="font-semibold text-white mb-3">Search results</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {results.map((item) => (
                <div key={item.id} className="text-sm p-3 rounded-lg border border-slate-800 bg-slate-950/40">
                  <p className="font-medium text-slate-100">{item.title}</p>
                  <p className="text-slate-400">{item.category || 'General'}</p>
                  <p className="text-xs text-slate-500">
                    {item.is_registered ? 'Registered local business (prioritized)' : 'Nearby fallback place'}
                  </p>
                </div>
              ))}
              {results.length === 0 && <p className="text-sm text-slate-500">Run a search to view results.</p>}
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <form onSubmit={handleCreateListing} className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="font-semibold text-white">Register your nearby business</h3>
            <input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              required
              placeholder="Business name"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
            />
            <input
              value={businessCategory}
              onChange={(e) => setBusinessCategory(e.target.value)}
              placeholder="Category (optional)"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
            />
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this business offer?"
              className="w-full h-24 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
            />
            <button type="submit" className="w-full px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold">Submit listing</button>
            {formMessage && <p className="text-xs text-slate-300">{formMessage}</p>}
          </form>

          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4">
            <h3 className="font-semibold text-white mb-3">Top 5 ticket contributors</h3>
            <button
              onClick={loadTopContributors}
              className="text-xs mb-3 px-3 py-1 rounded-lg border border-slate-700 hover:border-indigo-500/50"
            >
              Refresh leaderboard
            </button>
            <div className="space-y-2">
              {contributors.map((item, index) => (
                <div key={item.user_id} className="text-sm p-2 rounded-lg border border-slate-800 bg-slate-950/40">
                  <p className="font-medium text-slate-100">#{index + 1} User {item.user_id.slice(0, 8)}</p>
                  <p className="text-slate-400 text-xs">Score {item.contribution_score} • Tickets {item.tickets_count} • Listings {item.listings_count}</p>
                </div>
              ))}
              {contributors.length === 0 && <p className="text-sm text-slate-500">No contributions yet.</p>}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
