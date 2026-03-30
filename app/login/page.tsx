"use client";
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { supabase } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isRedirecting, setIsRedirecting] = useState(false);
  
  // Capture the destination. If none, default to home.
  const nextDestination = searchParams.get('next') || '/';

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        if (!isRedirecting) {
          setIsRedirecting(true);

          // 1. Grab the 'next' param directly inside the effect
          const nextParam = searchParams.get('next');
          
          // 2. Debug: See what the Login page actually sees
          console.log("Login Success. 'next' param is:", nextParam);

          // 3. Fallback logic: if nextParam is null or empty, go to home
          const destination = nextParam && nextParam !== 'null' ? nextParam : '/';

          setTimeout(() => {
            router.push(destination);
            router.refresh();
          }, 150);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [router, searchParams, isRedirecting]);

  return (
    <div className="max-w-md mx-auto p-8 pt-20">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-black text-slate-900">Welcome Back</h1>
        <p className="text-slate-500 font-medium italic">Log in to secure your court</p>
      </div>
      
      <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
        {isRedirecting ? (
          <div className="flex flex-col items-center py-10 space-y-4">
            <div className="w-8 h-8 border-4 border-slate-200 border-t-black rounded-full animate-spin" />
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Redirecting...</p>
          </div>
        ) : (
          <Auth
            supabaseClient={supabase as any}
            appearance={{ 
              theme: ThemeSupa,
              variables: {
                default: {
                  colors: { brand: '#000000', brandAccent: '#333333' },
                  radii: { buttonBorderRadius: '12px', inputBorderRadius: '12px' }
                }
              }
            }}
            providers={['google']}
            // Crucial for Google/Magic Link redirects
            redirectTo={`${typeof window !== 'undefined' ? window.location.origin : ''}${nextDestination}`}
          />
        )}
      </div>
    </div>
  );
}