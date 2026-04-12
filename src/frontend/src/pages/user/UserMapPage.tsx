import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { MapPin, Search, Store, Zap, Trophy, RefreshCcw, LayoutGrid } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { UserMapCanvas, type UserMapMarker } from '../../components/UserMapCanvas.tsx';
import { UserShell } from '../../components/UserShell.tsx';
import { motion } from 'framer-motion';

// ... (Result and Contributor interfaces remain the same) ...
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
  const { session } = useAuth();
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
  const [searching, setSearching] = useState(false);
  const [isAiMode, setIsAiMode] = useState(false);
  const [focusCoords, setFocusCoords] = useState<[number, number] | null>(null);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  // ... (useMemo markers, baseUrl, sendConsent, askLocation, loadTopContributors, handleSearch, handleCreateListing remain mostly similar in logic, just updated for visuals) ...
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
      setConsentStatus('Geolocation not supported');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCurrentLocation([lat, lng]);
        setConsentStatus('Location synchronized');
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

    setSearching(true);
    const params = new URLSearchParams({ q: query.trim(), limit: '20' });
    if (currentLocation) {
      params.set('latitude', currentLocation[0].toString());
      params.set('longitude', currentLocation[1].toString());
    }

    try {
      const res = await fetch(`${baseUrl}/community/listings/search?${params.toString()}`, {
        headers: { Authorization: `Bearer ${jwtToken}` },
      });
      const data = await res.json();
      setResults(data.results || []);
      await loadTopContributors();
    } finally {
      setSearching(false);
    }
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
      setFormMessage(data.detail || 'Access denied for unit registration');
      return;
    }

    setBusinessName('');
    setBusinessCategory('');
    setDescription('');
    setFormMessage('Intelligence submitted successfully');
    await loadTopContributors();
  };

  const handleAiSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setAiMessage(null);
    try {
      const res = await fetch(`${baseUrl}/community/ai-search`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${jwtToken}`, 
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'AI processing failed');

      setAiMessage(data.planner_message);
      
      const focusAction = data.actions?.find((a: any) => a.type === 'set_focus');
      if (focusAction) {
        setFocusCoords([focusAction.lat, focusAction.lng]);
      }
    } catch (err: any) {
      setAiMessage(`Error: ${err.message}`);
    } finally {
      setSearching(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isAiMode) {
      handleAiSearch();
    } else {
      handleSearch(e);
    }
  };

  return (
    <UserShell>
      <div className="grid xl:grid-cols-[2fr_1fr] gap-8">
        {/* Left Column: Search & Map */}
        <div className="space-y-6">
          {/* Status Header */}
          <div className="flex flex-wrap gap-4 items-center justify-between bg-white/[0.02] border border-white/5 rounded-3xl p-6 backdrop-blur-md">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#4ade80]/10 flex items-center justify-center text-[#4ade80] shadow-inner shadow-green-500/10">
                <MapPin size={22} strokeWidth={2.5} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-500 leading-none mb-1.5">Sensor Status</p>
                <div className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${currentLocation ? 'bg-[#4ade80] animate-pulse' : 'bg-red-500'}`} />
                  <p className="text-sm font-black text-white">{consentStatus}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsAiMode(!isAiMode)}
                className={`px-5 py-3 rounded-2xl border transition-all flex items-center gap-3 text-[10px] font-black uppercase tracking-widest ${
                  isAiMode 
                    ? 'bg-[#4ade80]/20 border-[#4ade80]/40 text-[#4ade80]' 
                    : 'bg-white/5 border-white/5 text-slate-400'
                }`}
              >
                <Zap size={14} className={isAiMode ? 'fill-[#4ade80]' : ''} />
                AI Mode: {isAiMode ? 'Enabled' : 'Disabled'}
              </button>
              <button
                onClick={askLocation}
                className="px-6 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-[10px] font-black uppercase tracking-widest flex items-center gap-3 transition-all active:scale-95"
              >
                <RefreshCcw size={14} className="text-slate-500" />
                Sync GPS
              </button>
            </div>
          </div>

          {/* Search Box */}
          <div className="space-y-4">
            <form onSubmit={handleFormSubmit} className="relative group">
              <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none">
                <Search className={`w-5 h-5 ${searching ? 'text-[#4ade80] animate-pulse' : 'text-slate-500 group-focus-within:text-[#4ade80]'} transition-colors`} />
              </div>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isAiMode ? "Ask AI: 'Find the nearest park' or 'Focus on Ahmedabad Airport'..." : "Search local intelligence, infrastructure, or business units..."}
                className={`w-full bg-white/[0.03] border rounded-[2rem] pl-16 pr-40 py-6 text-sm font-bold text-white placeholder:text-slate-600 focus:outline-none transition-all shadow-2xl ${
                  isAiMode ? 'border-[#4ade80]/30 focus:border-[#4ade80]/60' : 'border-white/5 focus:border-[#4ade80]/40'
                }`}
              />
              <button 
                type="submit" 
                disabled={searching}
                className={`absolute right-3 top-1/2 -translate-y-1/2 px-8 py-3.5 rounded-2xl text-black text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-lg shadow-green-500/20 disabled:opacity-50 ${
                  isAiMode ? 'bg-[#4ade80] hover:bg-[#52ee8a]' : 'bg-white hover:bg-slate-200'
                }`}
              >
                {searching ? 'Processing...' : isAiMode ? 'Consult AI' : 'Scan Area'}
              </button>
            </form>
            
            {aiMessage && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#4ade80]/10 border border-[#4ade80]/20 rounded-2xl p-4"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#4ade80] animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#4ade80]">AI Analyst Feedback</span>
                </div>
                <p className="text-[11px] font-bold text-slate-200 leading-relaxed italic">"{aiMessage}"</p>
              </motion.div>
            )}
          </div>

          {/* Map Container */}
          <div className="rounded-[3rem] overflow-hidden border border-white/5 shadow-2xl relative h-[600px] bg-slate-900 group">
            <div className="absolute inset-0 bg-[#4ade80]/5 pointer-events-none mix-blend-overlay z-10" />
            <div className="absolute top-6 left-6 z-20 flex items-center gap-2 px-4 py-2 bg-black/40 backdrop-blur-md rounded-full border border-white/10">
               <div className="w-2 h-2 rounded-full bg-[#4ade80] animate-pulse" />
               <span className="text-[10px] font-black uppercase tracking-widest text-white/80">
                 {isAiMode ? 'AI Positioning Engine Active' : 'Live Engine Active'}
               </span>
            </div>
            <UserMapCanvas markers={markers} currentLocation={currentLocation} focusCoords={focusCoords} />
          </div>

          {/* Results Grid */}
          <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-10 overflow-hidden">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/5 rounded-2xl">
                  <LayoutGrid size={20} className="text-slate-400" />
                </div>
                <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-500">Grid Intelligence</h2>
              </div>
              <span className="text-[10px] font-black text-[#4ade80] bg-[#4ade80]/10 px-4 py-2 rounded-full border border-[#4ade80]/20 uppercase tracking-widest">{results.length} Nodes Found</span>
            </div>
            
            <div className="grid sm:grid-cols-2 gap-4 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
              {results.map((item) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={item.id} 
                  className="group p-6 rounded-3xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] hover:border-[#4ade80]/30 transition-all cursor-pointer"
                >
                  <div className="flex justify-between items-start mb-3">
                    <p className="font-black text-white text-base tracking-tight">{item.title}</p>
                    {item.is_registered && (
                      <div className="text-[8px] font-black uppercase tracking-widest bg-[#4ade80] text-black px-2 py-1 rounded-lg">Verified</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-slate-600" />
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none">{item.category || 'Environmental Node'}</p>
                  </div>
                </motion.div>
              ))}
              {results.length === 0 && (
                <div className="sm:col-span-2 py-20 text-center">
                  <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-6">
                    <Search size={32} className="text-slate-700" />
                  </div>
                  <p className="text-xs font-black uppercase tracking-[0.3em] text-slate-600">Awaiting Signal Synchronization</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Side Controls */}
        <aside className="space-y-8">
          {/* Register Form */}
          <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-10 space-y-8 relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-10 h-10 rounded-xl bg-[#4ade80]/10 flex items-center justify-center text-[#4ade80]">
                  <Store size={20} strokeWidth={2.5} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-[0.2em] text-white">Register Unit</h3>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Submit Ground Truth</p>
                </div>
              </div>
              
              <form onSubmit={handleCreateListing} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-slate-600 ml-2">Identity</label>
                  <input
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    required
                    placeholder="Unit or Vendor Name"
                    className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 text-xs font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-[#4ade80]/40 focus:bg-white/10 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-slate-600 ml-2">Classification</label>
                  <input
                    value={businessCategory}
                    onChange={(e) => setBusinessCategory(e.target.value)}
                    placeholder="e.g. Retail, Infrastructure, Mobility"
                    className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 text-xs font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-[#4ade80]/40 focus:bg-white/10 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-slate-600 ml-2">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Detail offerings or site characteristics..."
                    className="w-full h-32 bg-white/5 border border-white/5 rounded-2xl px-5 py-4 text-xs font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-[#4ade80]/40 focus:bg-white/10 transition-all resize-none"
                  />
                </div>
                
                <button 
                  type="submit" 
                  className="w-full py-5 rounded-2xl bg-white text-black text-[10px] font-black uppercase tracking-[0.3em] hover:bg-[#4ade80] transition-all shadow-xl active:scale-95"
                >
                  Authorize Submission
                </button>
                
                {formMessage && (
                  <motion.p 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={`text-[10px] font-black uppercase tracking-widest text-center mt-4 ${formMessage.includes('success') ? 'text-[#4ade80]' : 'text-red-400'}`}
                  >
                    {formMessage}
                  </motion.p>
                )}
              </form>
            </div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#4ade80]/5 blur-[40px] rounded-full" />
          </div>

          {/* Marketplace/Leaderboard */}
          <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-10 space-y-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                  <Trophy size={20} />
                </div>
                <h3 className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-500">Leaderboard</h3>
              </div>
              <button
                onClick={loadTopContributors}
                className="p-3 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 transition-colors group"
              >
                <RefreshCcw size={14} className="text-slate-500 group-hover:text-white transition-colors" />
              </button>
            </div>

            <div className="space-y-6">
              {contributors.map((item, index) => (
                <motion.div 
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  key={item.user_id} 
                  className="flex items-center gap-5 group"
                >
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-xs border border-white/5 ${index === 0 ? 'bg-amber-500/20 text-amber-500 border-amber-500/20 shadow-lg shadow-amber-500/10' : 'bg-white/5 text-slate-500'}`}>
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="text-[11px] font-black text-white uppercase tracking-widest leading-none mb-2">Operator {item.user_id.slice(0, 6)}</p>
                    <div className="flex items-center gap-4">
                       <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Score <span className="text-[#4ade80]">{item.contribution_score}</span></span>
                       <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Nodes <span className="text-white">{item.listings_count}</span></span>
                    </div>
                  </div>
                </motion.div>
              ))}
              {contributors.length === 0 && (
                <div className="text-center py-12 space-y-4">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#4ade80] animate-ping mx-auto" />
                  <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest italic">Syncing global signals...</p>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </UserShell>
  );
}
