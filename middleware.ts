import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  // 1. Create an initial response
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  // 2. Initialize Supabase Server Client
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          // Update request and response cookies simultaneously
          request.cookies.set({ name, value, ...options })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  // 3. REFRESH SESSION (Crucial for SSR)
  // This re-validates the user session on every protected request
  const { data: { user } } = await supabase.auth.getUser()

  // --- DEBUG LOGS (Watch your Terminal, not Browser Console) ---
  console.log("MIDDLEWARE CHECK:", {
    path: request.nextUrl.pathname,
    hasUser: !!user,
    email: user?.email
  });
  // -------------------------------------------------------------

  // 4. PROTECTED ROUTE LOGIC
  // If no user is found and they are trying to hit /profile or /checkout
  if (!user && (request.nextUrl.pathname.startsWith('/profile') || request.nextUrl.pathname.startsWith('/checkout'))) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    // Optional: add a redirect parameter so they come back after login
    url.searchParams.set('next', request.nextUrl.pathname)
    return NextResponse.redirect(url)
  }

  return response
}

// 5. MATCHERS
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (IMPORTANT: Allow API calls to bypass middleware redirects)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}