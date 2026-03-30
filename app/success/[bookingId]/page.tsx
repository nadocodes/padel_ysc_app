"use client";
import { useParams, useRouter } from 'next/navigation';

export default function SuccessPage() {
  const params = useParams();
  const router = useRouter();
  const slotId = params.slotId as string;

  return (
    <div className="max-w-md mx-auto p-12 text-center pt-32 font-sans">
      {/* Success Icon */}
      <div className="mb-8 inline-flex items-center justify-center w-24 h-24 rounded-full bg-green-50 text-green-500 shadow-sm">
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
        </svg>
      </div>
      
      <h1 className="text-4xl font-black mb-4 text-slate-900 tracking-tight">
        ALL SET!
      </h1>
      
      <p className="text-slate-500 mb-12 text-lg font-medium">
        Your booking is confirmed. <br />
        See you on the court!
      </p>

      <div className="space-y-4">
        <button 
          onClick={() => router.push('/')}
          className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-black transition-all shadow-xl active:scale-95"
        >
          Back to Calendar
        </button>
        
        <p className="text-[10px] text-slate-300 uppercase tracking-[0.2em] font-bold">
          Ref: {slotId?.slice(0, 8)}
        </p>
      </div>
    </div>
  );
}