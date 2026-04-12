import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, ArrowRight, AlertCircle, Building2, User } from 'lucide-react';
import { supabase } from '../../lib/supabase.ts';
import { useAuth } from '../../contexts/AuthContext.tsx';

export function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'user' | 'company'>('user');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { user, role: currentRole, loading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && user) {
      navigate(currentRole === 'company' ? '/company/home' : '/user/home', { replace: true });
    }
  }, [user, currentRole, authLoading, navigate]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      } else {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              role: role,
            },
          },
        });
        if (signUpError) throw signUpError;
        alert('Account created! Please check your email or log in if email confirmation is disabled.');
        setIsLogin(true);
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-black overflow-hidden selection:bg-green-500/30">
      {/* Left Branding Panel */}
      <motion.div
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:flex lg:w-[45%] flex-col justify-between relative overflow-hidden"
        style={{
          background: 'linear-gradient(160deg, #0d2318 0%, #0a1c12 40%, #061009 100%)',
        }}
      >
        {/* Grid overlay */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: 'linear-gradient(rgba(74,222,128,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(74,222,128,0.6) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        {/* Radial glow */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 70% 60% at 30% 40%, rgba(74,222,128,0.12) 0%, transparent 70%)' }} />

        {/* Logo */}
        <div className="relative z-10 p-12">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-black text-xl shadow-lg shadow-green-500/40" style={{ background: '#4ade80' }}>P</div>
            <span className="text-white font-extrabold tracking-widest text-sm uppercase">Pragati GIS</span>
          </div>
        </div>

        {/* Headline */}
        <div className="relative z-10 px-12 pb-12">
          <motion.h2
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="text-white font-black leading-[1.05]"
            style={{ fontSize: 'clamp(40px, 5vw, 64px)', letterSpacing: '-0.02em' }}
          >
            Spatial Intelligence<br />
            for <span style={{ color: '#4ade80', textShadow: '0 0 30px rgba(74,222,128,0.4)' }}>High-STAKE</span><br />
            Decisions.
          </motion.h2>
          <p className="mt-6 text-slate-400 text-lg max-w-sm leading-relaxed">
            The most advanced geospatial site analyzer for EV, Retail, and Infrastructure teams.
          </p>
        </div>

        {/* Footer */}
        <div className="relative z-10 p-12 pt-0">
          <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: 'rgba(255,255,255,0.2)', fontFamily: 'monospace' }}>
            © 2026 PRAGATI GIS · GEOSPATIAL ANALYSIS UNIT
          </p>
        </div>
      </motion.div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 relative" style={{ background: '#f5f1ea' }}>
        {/* Subtle background texture */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

        <motion.div
          key={isLogin ? 'login' : 'signup'}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="w-full max-w-[440px] relative z-10"
        >
          {/* Mobile Logo */}
          <div className="flex items-center gap-3 mb-12 lg:hidden">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-black text-xl shadow-lg shadow-green-500/20" style={{ background: '#4ade80' }}>P</div>
            <span className="font-extrabold tracking-widest text-sm uppercase text-slate-800">Pragati GIS</span>
          </div>

          <div className="mb-10">
            <h1 className="font-black text-slate-900 mb-2" style={{ fontSize: 42, letterSpacing: '-0.03em' }}>
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-slate-500 font-medium">
              {isLogin ? 'Continue your geospatial site analysis.' : 'Start analyzing locations with AI-powered data.'}
            </p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-start gap-3 p-4 rounded-2xl mb-8 text-sm leading-relaxed"
              style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#dc2626' }}
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span className="font-semibold">{error}</span>
            </motion.div>
          )}

          <form onSubmit={handleAuth} className="space-y-6">
            {!isLogin && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-3">I am representing a...</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('user')}
                    className={`flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs font-bold transition-all border-2 ${role === 'user' ? 'bg-slate-900 border-slate-900 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}
                  >
                    <User size={14} /> Individual
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('company')}
                    className={`flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs font-bold transition-all border-2 ${role === 'company' ? 'bg-slate-900 border-slate-900 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}
                  >
                    <Building2 size={14} /> Enterprise
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-slate-600 mb-2">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="email@example.com"
                className="w-full px-5 py-4 rounded-2xl text-slate-900 placeholder-slate-400 text-sm font-semibold transition-all border-2 border-transparent bg-slate-200 focus:bg-white focus:border-green-500/50 outline-none"
                style={{ boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.02)' }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-slate-600 mb-2">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-5 py-4 rounded-2xl text-slate-900 placeholder-slate-400 text-sm font-semibold transition-all border-2 border-transparent bg-slate-200 focus:bg-white focus:border-green-500/50 outline-none pr-12"
                  style={{ boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.02)' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.01, boxShadow: '0 8px 30px rgba(74,222,128,0.45)' }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-4 rounded-2xl font-extrabold text-[#05150c] text-sm uppercase tracking-[0.22em] flex items-center justify-center gap-2.5 transition-all disabled:opacity-60 bg-[#4ade80] shadow-[0_10px_25px_-5px_rgba(74,222,128,0.4)] hover:bg-[#52ee8a]"
            >
              {loading ? (
                <div className="w-5 h-5 border-3 border-[#05150c]/20 border-t-[#05150c] rounded-full animate-spin" />
              ) : (
                <div className="flex items-center justify-center gap-2 translate-x-1">
                  {isLogin ? 'Sign In' : 'Create Account'} 
                  <ArrowRight size={18} strokeWidth={2.5} />
                </div>
              )}
            </motion.button>
          </form>

          <div className="mt-10 pt-10 border-t-2 border-slate-200/60 text-center">
            <p className="text-sm font-bold text-slate-500">
              {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
              <button
                onClick={() => { setIsLogin(!isLogin); setError(null); }}
                className="text-green-600 hover:text-green-700 transition-colors ml-1"
              >
                {isLogin ? 'Register Now' : 'Sign In'}
              </button>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
