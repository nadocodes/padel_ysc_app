"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format, parseISO, getDay } from 'date-fns';
import { supabase } from '@/lib/supabase';
import { useSearchParams } from 'next/navigation';

export default function BookingCalendar({ initialData }: { initialData: Record<string, any[]> }) {
  const router = useRouter();
  const dates = Object.keys(initialData);
  const [myBookings, setMyBookings] = useState<string[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const firstDayIndex = getDay(parseISO(dates[0]));
  const blanks = Array.from({ length: firstDayIndex }, (_, i) => i);

  const searchParams = useSearchParams();

  useEffect(() => {
    const lockTime = searchParams.get('lockTime');
    if (lockTime) {
      // 1. Create a fake slot object to match what handleBooking expects
      const pendingSlot = { start_time: lockTime, status: 'available' };
      
      // 2. Trigger the booking logic automatically now that they are logged in
      handleBooking(pendingSlot);
      
      // 3. Clean the URL so it doesn't keep trying to lock on every refresh
      router.replace('/'); 
    }
  }, [searchParams]);

  useEffect(() => {
    const saved = localStorage.getItem('padel_bookings');
    if (saved) setMyBookings(JSON.parse(saved));

    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);
    };
    getUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleDelete = async (slotId: string) => {
    // PREVENT: Don't try to delete temp IDs that aren't in the DB
    if (slotId.startsWith('temp-')) {
        console.warn("Cannot cancel a slot that isn't in the database.");
        return;
    }

    if (!confirm("Are you sure you want to cancel?")) return;
    setLoadingId(slotId);
    try {
      const res = await fetch(`/api/cancel-slot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slotId }),
      });

      if (res.ok) {
        const updated = myBookings.filter(id => id !== slotId);
        setMyBookings(updated);
        localStorage.setItem('padel_bookings', JSON.stringify(updated));
        window.location.reload(); 
      } else {
        const err = await res.json();
        alert(`Error: ${err.error}`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingId(null);
    }
  };


  const handleBooking = async (slot: any) => {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      // We tell the login page: "Come back to the calendar, but add this time to the URL"
      const nextPath = encodeURIComponent(`/?lockTime=${slot.start_time}`);
      router.push(`/login?next=${nextPath}`);
      return;
    }

    setLoadingId(slot.id);

    try {
      const res = await fetch('/api/lock-slot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startTime: slot.start_time }),
      });
      
      const data = await res.json();

      if (res.ok && data.id) {
        // CRITICAL: Navigate using data.id (the real UUID from Supabase)
        // NOT slot.id (which might be "temp-177...")
        router.push(`/checkout/${data.id}`); 
      } else {
        console.error("Lock failed:", data.error);
        setLoadingId(null);
      }
    } catch (err) {
      setLoadingId(null);
    }
  };
  
  // ... (Date picker UI remains the same) ...
  if (!selectedDate) {
    return (
        <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-2xl p-8 transition-all">
          <div className="grid grid-cols-7 mb-4 border-b border-slate-100 pb-4">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-3">
            {blanks.map(b => <div key={`blank-${b}`} />)}
            {dates.map((dateStr) => {
              const dateObj = parseISO(dateStr);
              const isToday = format(new Date(), 'yyyy-MM-dd') === dateStr;
              return (
                <button
                  key={dateStr}
                  onClick={() => setSelectedDate(dateStr)}
                  className={`group aspect-square flex flex-col items-center justify-center rounded-2xl transition-all duration-200
                    ${isToday ? 'bg-blue-600 text-white shadow-blue-200 shadow-lg scale-105' : 'bg-slate-50 hover:bg-slate-900 hover:text-white'}
                  `}
                >
                  <span className={`text-xl font-black ${isToday ? 'text-white' : 'text-slate-800 group-hover:text-white'}`}>
                    {format(dateObj, 'd')}
                  </span>
                  <span className="text-[9px] font-bold uppercase opacity-60">
                    {initialData[dateStr].length} slots
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      );
  }

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-xl p-8 animate-in fade-in zoom-in-95 duration-300">
      <div className="flex items-center justify-between mb-10 pb-6 border-b border-slate-100">
        <button onClick={() => setSelectedDate(null)} className="px-4 py-2 bg-slate-100 rounded-full text-xs font-black text-slate-600 hover:bg-slate-200 transition-colors">
          ← CHANGE DATE
        </button>
        <div className="text-right">
          <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">Current Selection</p>
          <h2 className="text-2xl font-black text-slate-900 leading-none">
            {format(parseISO(selectedDate), 'EEEE, MMMM do')}
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {initialData[selectedDate]?.map((slot) => {
          const time = format(parseISO(slot.start_time), 'HH:mm');
          
          // 1. A slot is only a REAL database record if it doesn't start with "temp-"
          // This is the most important line to fix your error!
          const isRealRecord = slot.id && !slot.id.toString().startsWith('temp-');
          
          // 2. Availability Check
          const isAvailable = slot.status === 'available';
          
          // 3. Ownership Check: Only TRUE if it's a real DB row AND (LocalStorage or DB match)
          const isMineDB = isRealRecord && currentUser && slot.user_id === currentUser.id;
          const isMineLocally = isRealRecord && myBookings.includes(slot.id);
          const isActuallyMine = isMineDB || isMineLocally;

          return (
            <div key={slot.id} className="relative">
              <button
                onClick={() => handleBooking(slot)}
                // If it's NOT available and NOT yours, it's blocked (Taken)
                disabled={(!isAvailable && !isActuallyMine) || loadingId === slot.id}
                className={`w-full py-5 rounded-2xl border-2 text-center transition-all ${
                  isAvailable 
                    ? 'border-slate-100 bg-white hover:border-blue-600 active:scale-95' 
                    : isActuallyMine 
                      ? 'border-blue-600 bg-blue-50 shadow-inner' 
                      : 'bg-slate-50 border-transparent opacity-30 grayscale cursor-not-allowed'
                }`}
              >
                <p className={`text-lg font-black ${isAvailable || isActuallyMine ? 'text-slate-900' : 'text-slate-400'}`}>
                  {loadingId === slot.id ? '...' : time}
                </p>
                <p className="text-[10px] font-bold uppercase mt-1">
                  {isAvailable ? 'Select' : isActuallyMine ? 'My Court' : 'Taken'}
                </p>
              </button>

              {/* 4. CANCEL BUTTON: Strictly only for real records you own */}
              {/* Inside your slot.map() function */}
              {isActuallyMine && isRealRecord && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(slot.id);
                  }}
                  className={`absolute -top-2 -right-1 text-white text-[8px] font-black px-2 py-1 rounded-full shadow-lg z-20 transition-all ${
                    slot.status === 'booked' ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-500 hover:bg-amber-600'
                  }`}
                >
                  {slot.status === 'booked' ? 'CANCEL' : 'RELEASE'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}