import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.tsx';
import { Map, Zap, BarChart3, LogOut } from 'lucide-react';

export function LandingPage() {
  const { user, role, signOut } = useAuth();

  // If already logged in, redirect to respective dashboard
  if (user) {
    if (role === 'company') {
      return <Navigate to="/company/dashboard" replace />;
    }
    // If we had a user dashboard, redirect there, but for now we stay or show a basic user view
    // return <Navigate to="/user/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      {/* Navigation */}
      <nav className="flex items-center justify-between p-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-2 rounded-xl shadow-lg shadow-blue-500/20">
            <span className="text-white font-black text-xl">PG</span>
          </div>
          <span className="text-xl font-bold tracking-tight text-white">Pragati GIS</span>
        </div>
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <span className="text-sm font-medium text-slate-400">
                Logged in as <span className="text-indigo-400 capitalize">{role}</span>
              </span>
              <button 
                onClick={() => signOut()}
                className="flex items-center gap-2 text-sm font-semibold bg-slate-800 text-slate-200 px-4 py-2 rounded-lg hover:bg-slate-700 transition-colors border border-slate-700"
              >
                <LogOut className="w-4 h-4" />
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/auth" className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
                Log in
              </Link>
              <Link to="/auth" className="text-sm font-semibold bg-white text-slate-900 px-4 py-2 rounded-lg hover:bg-slate-100 transition-colors border border-transparent">
                Get Started
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 pt-20 pb-32">
        <div className="text-center max-w-3xl mx-auto space-y-8">
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
            Spatial Intelligence for Modern Teams
          </h1>
          <p className="text-lg md:text-xl text-slate-400 leading-relaxed">
            Discover optimal locations, analyze geographic data, and make data-driven decisions with our advanced geospatial engine.
          </p>
          <div className="flex items-center justify-center gap-4 pt-4">
            <Link to="/auth" className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg shadow-indigo-500/25 transition-all">
              Join as a User
            </Link>
            <Link to="/auth" className="bg-slate-800 hover:bg-slate-700 text-white px-8 py-4 rounded-xl font-bold text-lg border border-slate-700 transition-all">
              Enterprise Access
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid md:grid-cols-3 gap-8 mt-32">
          <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl group-hover:bg-blue-500/20 transition-all"></div>
            <Map className="w-10 h-10 text-blue-400 mb-6" />
            <h3 className="text-xl font-bold text-white mb-3">Interactive Mapping</h3>
            <p className="text-slate-400 leading-relaxed">Explore high-resolution, hardware-accelerated vector maps built for performance.</p>
          </div>
          <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl group-hover:bg-indigo-500/20 transition-all"></div>
            <Zap className="w-10 h-10 text-indigo-400 mb-6" />
            <h3 className="text-xl font-bold text-white mb-3">AI Site Discovery</h3>
            <p className="text-slate-400 leading-relaxed">Describe what you are looking for in plain language, and let AI weight the exact parameters.</p>
          </div>
          <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl group-hover:bg-emerald-500/20 transition-all"></div>
            <BarChart3 className="w-10 h-10 text-emerald-400 mb-6" />
            <h3 className="text-xl font-bold text-white mb-3">Predictive Demographics</h3>
            <p className="text-slate-400 leading-relaxed">Overlay predictive growth algorithms to see where cities are expanding before they do.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
