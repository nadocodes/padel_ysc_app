import { supabase } from '@/lib/supabase';
import BookingCalendar from '@/components/BookingCalendar';
import { addDays, startOfDay, addMinutes, isAfter, format, subMinutes } from 'date-fns';

export const revalidate = 0;

export default async function Home() {
  const now = new Date();
  const lockThreshold = subMinutes(now, 5);

  // 1. Fetch the slots (user_id is included in *)
  const { data: dbSlots } = await supabase
    .from('slots')
    .select('*')
    .in('status', ['locked', 'booked']);

  const groupedSchedule: Record<string, any[]> = {};

  for (let i = 0; i < 30; i++) {
    const dayStart = startOfDay(addDays(now, i));
    const dateKey = format(dayStart, 'yyyy-MM-dd');
    groupedSchedule[dateKey] = [];

    for (let minutes = 480; minutes <= 1320; minutes += 30) {
      const slotTime = addMinutes(dayStart, minutes);
      
      if (isAfter(slotTime, now)) {
        const dbMatch = dbSlots?.find(
          (s) => new Date(s.start_time).getTime() === slotTime.getTime()
        );

        const isExpiredLock = 
          dbMatch?.status === 'locked' && 
          new Date(dbMatch.locked_at) < lockThreshold;

        const effectiveStatus = isExpiredLock ? 'available' : (dbMatch?.status || 'available');

        // --- THE FIX IS HERE ---
        groupedSchedule[dateKey].push({
          id: dbMatch?.id || `temp-${slotTime.getTime()}`,
          start_time: slotTime.toISOString(),
          status: effectiveStatus,
          user_id: isExpiredLock ? null : (dbMatch?.user_id || null), // Pass the owner ID to the component
        });
      }
    }
  }

  return (
    <main className="max-w-md mx-auto p-4 pt-10">
      <h1 className="text-3xl font-black italic mb-8 tracking-tighter">PADEL YSC</h1>
      <BookingCalendar initialData={groupedSchedule} />
    </main>
  );
}