"use client";
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { supabase } from '@/lib/supabase';
import { useEffect, useState } from 'react';

export default function AuthUI() {
  const [origin, setOrigin] = useState('');

  // We use useEffect to set the origin to avoid "window is not defined" during SSR
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  return (
    <div className="max-w-md mx-auto p-8 bg-white rounded-3xl shadow-xl border border-slate-100">
      <Auth
        // The "as any" cast is a common fix for Auth UI version mismatches
        supabaseClient={supabase as any} 
        appearance={{ theme: ThemeSupa }}
        providers={['google', 'github']} 
        redirectTo={origin}
      />
    </div>
  );
}