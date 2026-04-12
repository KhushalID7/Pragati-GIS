import { BookOpen, Map as MapIcon, Info, Star, Shield, Users, Clock, Ticket, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserShell } from '../../components/UserShell.tsx';

export function UserDashboard() {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <UserShell>
      <div className="space-y-12">
        {/* Welcome Hero */}
        <section className="relative py-12 text-center md:text-left">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-5xl md:text-7xl font-black text-white tracking-tighter leading-[1] mb-6">
              Empowering <br />
              <span className="text-[#4ade80] text-glow-green">Spatial Intelligence.</span>
            </h2>
            <p className="text-xl text-slate-400 max-w-2xl font-medium leading-relaxed">
              Explore complex geospatial data, generate high-fidelity site scores, and contribute to the growing community of site intelligence operators.
            </p>
          </motion.div>
        </section>

        {/* Bento Grid */}
        <motion.section 
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-6"
        >
          {/* Main Action: Explorer */}
          <motion.div variants={item} className="md:col-span-4 lg:col-span-4 h-[440px] group relative rounded-[3rem] overflow-hidden bg-white/[0.02] border border-white/5 shadow-2xl">
            <Link to="/user/map" className="block w-full h-full p-12 relative z-10">
              <div className="h-full flex flex-col justify-between">
                <div>
                  <div className="p-5 bg-[#4ade80]/10 rounded-3xl w-fit mb-8 group-hover:scale-110 transition-transform duration-500">
                    <MapIcon className="w-10 h-10 text-[#4ade80]" />
                  </div>
                  <h4 className="text-4xl font-black text-white mb-4 tracking-tight">Interactive <br />Map Explorer</h4>
                  <p className="text-slate-400 leading-relaxed font-medium max-w-sm">
                    Access deep geographic data layers including population density, transit hubs, and competitive landscapes with real-time vector tiling.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[#4ade80] font-black uppercase tracking-[0.2em] text-xs">
                  Launch Platform <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
            </Link>
            {/* Visual background decoration */}
            <div className="absolute top-0 right-0 w-full h-full opacity-20 pointer-events-none group-hover:opacity-40 transition-opacity duration-700">
               <div className="absolute top-20 right-20 w-96 h-96 bg-[#4ade80]/20 blur-[80px] rounded-full" />
               <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(rgba(74,222,128,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(74,222,128,0.1) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
            </div>
          </motion.div>

          {/* Secondary Action: Tickets */}
          <motion.div variants={item} className="md:col-span-2 lg:col-span-2 h-[440px] group relative rounded-[3rem] overflow-hidden bg-white/[0.02] border border-white/5 shadow-2xl">
            <Link to="/user/tickets" className="block w-full h-full p-12 relative z-10">
              <div className="h-full flex flex-col justify-between">
                <div className="space-y-6">
                  <div className="p-5 bg-white/5 rounded-3xl w-fit group-hover:bg-white/10 transition-colors">
                    <Ticket className="w-10 h-10 text-white" />
                  </div>
                  <h4 className="text-3xl font-black text-white tracking-tight">Ground Truth <br />Operations</h4>
                  <p className="text-slate-400 leading-relaxed font-medium">
                    Submit local observations for moderation and help calibrate high-fidelity scoring engines.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-white font-black uppercase tracking-[0.2em] text-xs opacity-60 group-hover:opacity-100 transition-opacity">
                  Generate Ticket <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
            </Link>
            <div className="absolute bottom-0 right-0 w-64 h-64 bg-white/5 blur-[50px] rounded-full group-hover:bg-white/10 transition-all duration-700" />
          </motion.div>

          {/* Info Card: About */}
          <motion.div variants={item} className="md:col-span-3 lg:col-span-3 group relative rounded-[3rem] p-12 bg-white/[0.02] border border-white/5 overflow-hidden">
            <div className="relative z-10 space-y-8">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#4ade80]/10 rounded-2xl">
                  <Info className="w-6 h-6 text-[#4ade80]" />
                </div>
                <h3 className="text-2xl font-black text-white">System Protocol</h3>
              </div>
              <p className="text-slate-400 leading-relaxed text-lg font-medium italic">
                "Democratizing complex spatial data through advanced vector tiling and backend scoring algorithms."
              </p>
              <div className="grid grid-cols-2 gap-y-6 pt-4">
                {[
                  { icon: Shield, text: 'Secure Protocols' },
                  { icon: Users, text: 'Network Driven' },
                  { icon: Clock, text: 'O(1) Access' },
                  { icon: Star, text: 'Premium Assets' }
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3 text-xs font-black uppercase tracking-widest text-slate-300">
                    <feature.icon size={16} className="text-[#4ade80]" />
                    {feature.text}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Education Card: Learning Path */}
          <motion.div variants={item} className="md:col-span-3 lg:col-span-3 bg-[#4ade80] rounded-[3rem] p-12 text-black flex flex-col justify-between shadow-2xl shadow-green-500/20 relative overflow-hidden group">
            <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="space-y-6 relative z-10">
              <BookOpen className="w-12 h-12 text-black/40 group-hover:text-black transition-colors" />
              <h3 className="text-4xl font-black leading-tight tracking-tighter">Spatial <br />Intelligence <br />Academy</h3>
              <p className="text-black/70 font-bold leading-snug max-w-xs">
                Learn how spatial indices and H3 hexagonal scoring work under the hood.
              </p>
            </div>
            <button className="mt-12 bg-black text-white px-8 py-5 rounded-3xl font-black transition-all text-[10px] uppercase tracking-[0.3em] hover:scale-105 active:scale-95 shadow-xl shadow-black/20 relative z-10">
              Access Vault
            </button>
          </motion.div>
        </motion.section>

        {/* Roadmap Preview */}
        <section className="text-center py-20 border-t border-white/5">
          <motion.h3 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] mb-12"
          >
            Ecosystem Roadmap
          </motion.h3>
          <div className="flex flex-wrap justify-center gap-4">
             {['Custom Layers', 'PDF Export', 'Team Collab', 'API Access', 'Dark Mode V2'].map((tag, i) => (
               <motion.span 
                 key={tag} 
                 initial={{ opacity: 0, scale: 0.9 }}
                 whileInView={{ opacity: 1, scale: 1 }}
                 transition={{ delay: i * 0.1 }}
                 className="px-8 py-3 bg-white/[0.02] border border-white/5 rounded-full text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 shadow-sm transition-all hover:border-[#4ade80]/40 hover:text-white hover:bg-[#4ade80]/5 cursor-default"
               >
                 {tag}
               </motion.span>
             ))}
          </div>
        </section>
      </div>
    </UserShell>
  );
}
