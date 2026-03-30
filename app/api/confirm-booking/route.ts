import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  console.log("--- API START ---");
  
  // Use Service Role Key if you have it, or just Anon Key for now
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  try {
    const { slotId } = await request.json();
    console.log("Slot ID to update:", slotId);

    if (!slotId) {
      return NextResponse.json({ error: "Missing slotId" }, { status: 400 });
    }

    // 1. UPDATE STATUS
    console.log("Updating Supabase...");
    const { data, error } = await supabase
      .from('slots')
      .update({ status: 'booked' })
      .eq('id', slotId)
      .select();

    if (error) {
      console.error("Supabase Error:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data || data.length === 0) {
      console.log("No rows updated. ID might be wrong.");
      return NextResponse.json({ error: "Slot not found" }, { status: 404 });
    }

    console.log("Update Success! Row data:", data[0]);

    // 2. INSERT BOOKING (Optional for now, let's just get the update working)
    // await supabase.from('bookings').insert([{ slot_id: slotId }]);

    return NextResponse.json({ success: true });

  } catch (err: any) {
    console.error("Crash Error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}