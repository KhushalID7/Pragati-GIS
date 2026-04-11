import { LogOut, BookOpen, Map as MapIcon, Info, Star, Shield, Users, Clock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';

export function UserDashboard() {
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-indigo-500/30 overflow-y-auto">
      
      {/* Top Navigation */}
      <nav className="border-b border-white/5 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl text-white font-black text-xl shadow-lg shadow-indigo-500/20">
              PG
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">Pragati GIS</h1>
              <p className="text-[10px] font-medium text-slate-400 uppercase tracking-widest mt-0.5">Explorer Hub</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <span className="hidden md:block text-sm text-slate-400">
              Welcome, <span className="text-indigo-400 font-medium">{user?.email}</span>
            </span>
            <button 
              onClick={() => {
                console.log('Sign Out clicked');
                signOut();
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-red-500/10 border border-slate-700 hover:border-red-500/30 text-slate-300 hover:text-red-400 transition-all font-semibold text-sm cursor-pointer z-[100] relative"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-12 space-y-12">
        
        {/* Welcome Hero */}
        <section className="text-center space-y-4">
          <h2 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
            Your Spatial Gateway
          </h2>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            Welcome to the community explorer. You now have access to the Pragati GIS public intelligence data and educational workspace.
          </p>
        </section>

        {/* Project Info Bento Grid */}
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-slate-900/50 border border-white/5 rounded-3xl p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-500/10 rounded-2xl">
                <Info className="w-6 h-6 text-indigo-400" />
              </div>
              <h3 className="text-xl font-bold text-white">About Pragati GIS</h3>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Pragati GIS (Geospatial Information System) is an initiative aimed at democratizing complex spatial data. 
              Our platform uses advanced vector tiling and backend scoring algorithms to evaluate locations based on 
              real-world infrastructure, demographics, and environmental factors.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Shield className="w-4 h-4 text-emerald-400" />
                Secure Data Access
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Users className="w-4 h-4 text-emerald-400" />
                Community Driven
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Clock className="w-4 h-4 text-emerald-400" />
                Real-time Analysis
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Star className="w-4 h-4 text-emerald-400" />
                Premium Accuracy
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-3xl p-8 text-white flex flex-col justify-between shadow-xl shadow-indigo-500/10">
            <div className="space-y-4">
              <BookOpen className="w-10 h-10" />
              <h3 className="text-2xl font-bold">Learning Path</h3>
              <p className="text-indigo-100/80 text-sm">
                New to GIS? Explore our documentation on how spatial indices are calculated.
              </p>
            </div>
            <button className="mt-8 bg-white/10 hover:bg-white/20 border border-white/20 py-3 rounded-xl font-bold transition-all text-sm backdrop-blur-sm">
              Explore Resources
            </button>
          </div>
        </div>

        {/* Feature Highlights */}
        <section className="grid md:grid-cols-2 gap-8">
          <div className="bg-slate-900/50 border border-white/5 rounded-3xl p-8 space-y-4 hover:border-indigo-500/30 transition-all group">
            <MapIcon className="w-8 h-8 text-indigo-400 group-hover:scale-110 transition-transform" />
            <h4 className="text-lg font-bold text-white">Advanced Mapping</h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Interact with deep geographic data layers including population density, transit hubs, and competitive landscapes.
            </p>
          </div>
          <div className="bg-slate-900/50 border border-white/5 rounded-3xl p-8 space-y-4 hover:border-purple-500/30 transition-all group">
            <Star className="w-8 h-8 text-purple-400 group-hover:scale-110 transition-transform" />
            <h4 className="text-lg font-bold text-white">Smart Selection</h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Our backend calculates scores for every H3 hexagon on the fly, helping you find the highest performing zones.
            </p>
          </div>
        </section>

        {/* Roadmap Preview */}
        <div className="text-center py-12 border-t border-white/5">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em] mb-4">Coming Soon</h3>
          <div className="flex flex-wrap justify-center gap-3">
             {['Custom Layers', 'PDF Export', 'Team Collab', 'API Access', 'Dark Mode V2'].map(tag => (
               <span key={tag} className="px-4 py-1.5 bg-slate-900 border border-slate-800 rounded-full text-xs text-slate-400">
                 {tag}
               </span>
             ))}
          </div>
        </div>
      </main>
    </div>
  );
}
