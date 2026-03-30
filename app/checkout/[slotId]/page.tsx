"use client";
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useState } from 'react';

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const slotId = params.slotId as string;
  const [isloading, setIsLoading] = useState(false);

  // 1. CANCEL LOGIC: Unlocks the slot and sends them home
  const handleCancel = async () => {
    setIsLoading(true);
    try {
      // Set the slot back to available so others can see it
      await supabase
        .from('slots')
        .update({ status: 'available', locked_at: null })
        .eq('id', slotId);
      
      router.push('/');
    } catch (err) {
      console.error("Error unlocking slot:", err);
      router.push('/'); // Go home anyway
    }
  };

  const handleConfirm = async () => {
    setIsLoading(true); // Always set loading first!
    
    try {
      const { data: { user } } = await supabase.auth.getUser();

      // Ensure slotId is a valid UUID before sending
      if (slotId.startsWith('temp-')) {
        throw new Error("Invalid Slot ID. Please go back to the calendar and try again.");
      }

      // 1. Create the Booking Record
      const { data: booking, error: insertError } = await supabase
        .from('bookings')
        .insert([{ 
          slot_id: slotId,
          user_id: user?.id 
        }])
        .select()
        .single();

      if (insertError) throw insertError;

      // 2. CRITICAL: Update the Slot status to 'booked'
      // Without this, the calendar still thinks it's just 'locked'
      const { error: updateError } = await supabase
        .from('slots')
        .update({ 
          status: 'booked',
          user_id: user?.id // Keep the ownership consistent
        })
        .eq('id', slotId);

      if (updateError) throw updateError;

      // 3. Fallback for guests
      if (!user) {
        const existing = JSON.parse(localStorage.getItem('padel_bookings') || '[]');
        localStorage.setItem('padel_bookings', JSON.stringify([...existing, slotId]));
      }

      // 4. Success!
      router.push(`/success/${slotId}`); 

    } catch (err: any) {
      console.error("Booking failed:", err.message);
      alert("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto p-12 text-center">
      <h2 className="text-2xl font-black mb-6 text-slate-900">Secure Court</h2>
      
      <div className="space-y-3">
        <button 
          onClick={handleConfirm}
          disabled={isloading}
          className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg active:scale-95 transition-all disabled:opacity-50"
        >
          {isloading ? "Processing..." : "Confirm & Book Now"}
        </button>

        {/* NEW CANCEL BUTTON */}
        <button 
          onClick={handleCancel}
          disabled={isloading}
          className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-bold hover:bg-slate-200 active:scale-95 transition-all disabled:opacity-50"
        >
          Nevermind, Cancel
        </button>
      </div>

      <p className="mt-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
        Slot ID: {slotId.slice(0, 8)}...
      </p>
    </div>
  );
}