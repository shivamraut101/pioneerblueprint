import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// This route is responsible for exchanging a code for a user's session.
// It is called after a user clicks the confirmation link in their email.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // if "next" is in param, use it as the redirect URL
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // On successful verification, redirect the user to the onboarding page or the specified next path.
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // return the user to an error page with a generic error message
  console.error("Authentication Error: Invalid or expired confirmation link.")
  return NextResponse.redirect(`${origin}/login?error=Could not verify email. Please try logging in.`)
}
