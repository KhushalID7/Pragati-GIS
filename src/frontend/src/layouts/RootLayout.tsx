import { Outlet } from 'react-router-dom';
import { AuthProvider } from '../contexts/AuthContext.tsx';

export function RootLayout() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-purple-500/30">
        <Outlet />
      </div>
    </AuthProvider>
  );
}
