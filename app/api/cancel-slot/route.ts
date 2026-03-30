import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const cookieStore = await cookies();

  // 1. Initialize the Server Client for the API route
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          cookieStore.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          cookieStore.set({ name, value: '', ...options })
        },
      },
    }
  )

  try {
    const { slotId } = await request.json();

    // 2. Get the authenticated user
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 3. Delete the booking 
    // (The RLS policy you created earlier ensures users can only delete their own)
    const { error: bookingError } = await supabase
      .from('bookings')
      .delete()
      .eq('slot_id', slotId)
      .eq('user_id', user.id); 

    if (bookingError) throw bookingError;

    // 4. Reset the slot status to available
    // This will work now because we added the user_id column to slots!
    const { error: slotError } = await supabase
      .from('slots')
      .update({ 
        status: 'available', 
        locked_at: null,
        user_id: null 
      })
      .eq('id', slotId)
      .eq('user_id', user.id); // Extra safety: ensure it's THEIR slot

    if (slotError) throw slotError;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Cancel Error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}