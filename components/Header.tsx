"use client";
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Header() {
  const [user, setUser] = useState<any>(null);
  const pathname = usePathname();

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
    };
    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.location.href = '/'; 
  };

  return (
    <nav className="fixed top-0 left-0 right-0 bg-white/90 backdrop-blur-md border-b border-slate-100 z-50">
      <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link href="/" className="text-xl font-black italic tracking-tighter text-slate-900 group">
          PADEL <span className="text-blue-600 group-hover:text-blue-500 transition-colors">YSC</span>
        </Link>

        <div className="flex items-center gap-6">
          {user ? (
            <>
              {/* Profile Link */}
              <Link 
                href="/profile" 
                className={`text-[10px] font-black uppercase tracking-widest transition-colors ${
                  pathname === '/profile' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-900'
                }`}
              >
                My Bookings
              </Link>

              <div className="flex items-center gap-3 pl-6 border-l border-slate-100">
                <div className="text-right hidden md:block">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Active Member</p>
                  <p className="text-xs font-bold text-slate-900 leading-tight">{user.email?.split('@')[0]}</p>
                </div>
                <button 
                  onClick={handleSignOut}
                  className="px-4 py-2 bg-slate-900 text-white text-[10px] font-black rounded-full hover:bg-red-600 transition-all active:scale-95"
                >
                  LOGOUT
                </button>
              </div>
            </>
          ) : (
            <Link 
              href="/login" 
              className="px-6 py-2 bg-blue-600 text-white text-[10px] font-black rounded-full shadow-lg shadow-blue-100 hover:shadow-blue-200 hover:-translate-y-0.5 transition-all active:translate-y-0"
            >
              MEMBER LOGIN
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}