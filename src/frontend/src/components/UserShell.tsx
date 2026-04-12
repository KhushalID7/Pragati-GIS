import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut, Home, Map, Ticket, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { motion, AnimatePresence } from 'framer-motion';

interface UserShellProps {
  children: React.ReactNode;
}

export function UserShell({ children }: UserShellProps) {
  const { user, signOut } = useAuth();
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/user/home', icon: Home },
    { name: 'Explorer', path: '/user/map', icon: Map },
    { name: 'Tickets', path: '/user/tickets', icon: Ticket },
  ];

  return (
    <div className="min-h-screen bg-black text-white selection:bg-green-500/30 overflow-x-hidden">
      {/* Background ambient glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden overflow-y-auto">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-green-500/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-green-500/5 blur-[120px] rounded-full" />
      </div>

      {/* Navigation Header */}
      <nav className="fixed top-0 left-0 right-0 z-[100] border-b border-white/5 bg-black/40 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/user/home" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-[#4ade80] flex items-center justify-center font-black text-black text-xl shadow-lg shadow-green-500/20 group-hover:scale-110 transition-transform">
                P
              </div>
              <div className="hidden sm:block">
                <h1 className="text-sm font-black tracking-widest uppercase">Pragati GIS</h1>
                <p className="text-[10px] font-bold text-green-500/60 uppercase tracking-[0.2em] mt-0.5">Community Unit</p>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1 bg-white/5 p-1 rounded-2xl border border-white/5">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all ${
                      isActive 
                        ? 'bg-[#4ade80] text-black shadow-lg shadow-green-500/20' 
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <item.icon size={14} strokeWidth={2.5} />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden lg:flex flex-col items-end">
              <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none">
                <User size={10} /> {user?.email?.split('@')[0]}
              </div>
              <span className="text-[9px] font-medium text-green-500/50 mt-1 uppercase tracking-widest">Operator Active</span>
            </div>

            <button
              onClick={() => signOut()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-red-500/10 border border-white/5 hover:border-red-500/30 text-slate-400 hover:text-red-400 transition-all font-black text-[10px] uppercase tracking-widest"
            >
              <LogOut size={14} />
              Exit
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="relative pt-28 pb-12 px-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="max-w-7xl mx-auto"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Nav Fix */}
      <div className="md:hidden fixed bottom-6 left-6 right-6 z-[100] flex justify-center">
        <nav className="flex items-center gap-1 bg-black/60 backdrop-blur-xl p-1.5 rounded-3xl border border-white/10 shadow-2xl">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
                  isActive 
                    ? 'bg-[#4ade80] text-black shadow-lg shadow-green-500/20' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <item.icon size={20} />
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
