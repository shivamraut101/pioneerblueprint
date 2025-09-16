import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next(); // Initialize response

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll(): { name: string; value: string }[] {
          const cookies = request.cookies.getAll().map(({ name, value }) => ({
            name,
            value,
          }));
          return cookies;
        },
        setAll(cookies: { name: string; value: string; options: CookieOptions }[]): void {
          response = NextResponse.next();
          cookies.forEach(({ name, value, options }) => {
            response.cookies.set({ name, value, ...options });
          });
        },
      },
    }
  );

  // Check if the user is logged in
  let user = null;
  try {
    const { data: { user: fetchedUser } } = await supabase.auth.getUser();
    user = fetchedUser;
  } catch (error) {
    console.error("Error fetching user in middleware:", error);
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Handle root route (/)
  if (request.nextUrl.pathname === "/") {
    if (user) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    } else {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  // Refresh session for other routes
  try {
    await supabase.auth.getSession();
  } catch (error) {
    console.error("Error refreshing session in middleware:", error);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|login|signup|auth/callback).*)",
  ],
};