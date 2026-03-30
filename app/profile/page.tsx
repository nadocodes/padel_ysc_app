"use client";
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { format, parseISO } from 'date-fns';
import Link from 'next/link';

export default function ProfilePage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const fetchMyBookings = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('bookings')
      .select(`
        id,
        slot_id,
        slots (
          id,
          start_time
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (!error) setBookings(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchMyBookings();
  }, []);

  const handleCancel = async (slotId: string) => {
    if (!confirm("Are you sure you want to cancel this booking?")) return;
    
    setCancellingId(slotId);
    try {
      const res = await fetch('/api/cancel-slot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slotId }),
      });

      if (res.ok) {
        // Remove the booking from the UI list immediately
        setBookings(prev => prev.filter(b => b.slot_id !== slotId));
        alert("Booking cancelled successfully.");
      } else {
        const err = await res.json();
        alert(`Error: ${err.error}`);
      }
    } catch (error) {
      alert("Failed to connect to the server.");
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) return <div className="p-20 text-center font-black text-slate-300 italic tracking-tighter text-4xl">LOADING...</div>;

  return (
    <div className="max-w-2xl mx-auto p-8 pt-24">
      <h1 className="text-4xl font-black text-slate-900 mb-8 tracking-tighter">My Bookings</h1>
      
      {bookings.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border-2 border-dashed border-slate-200 text-center">
          <p className="text-slate-400 font-bold mb-4 text-sm">You haven't booked any courts yet.</p>
          <Link href="/" className="inline-block px-8 py-3 bg-blue-600 text-white font-black uppercase text-[10px] rounded-full shadow-lg shadow-blue-100">
            Book a Court Now →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex justify-between items-center group hover:border-blue-200 transition-all">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                  <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Confirmed</p>
                </div>
                <h3 className="text-xl font-black text-slate-900 leading-tight">
                  {format(parseISO(b.slots.start_time), 'EEEE, MMM do')}
                </h3>
                <p className="text-slate-500 font-bold">{format(parseISO(b.slots.start_time), 'HH:mm')}</p>
              </div>
              
              <div className="flex flex-col gap-2 items-end">
                <button 
                  onClick={() => handleCancel(b.slot_id)}
                  disabled={cancellingId === b.slot_id}
                  className="px-4 py-2 text-red-500 text-[10px] font-black rounded-full hover:bg-red-50 transition-colors disabled:opacity-50"
                >
                  {cancellingId === b.slot_id ? 'CANCELING...' : 'CANCEL BOOKING'}
                </button>
                <Link 
                  href="/" 
                  className="px-4 py-2 bg-slate-100 text-slate-400 text-[10px] font-black rounded-full hover:bg-slate-900 hover:text-white transition-all uppercase tracking-widest"
                >
                  View Calendar
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}