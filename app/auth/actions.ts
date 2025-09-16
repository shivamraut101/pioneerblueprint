"use server";

import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache'; // 1. Import revalidatePath

export async function signup(formData: FormData) {
  const headersList = await headers();
  const origin = headersList.get('origin');
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const supabase = await createClient();

  console.log('[Auth Action] Attempting to sign up user:', email);

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    console.error('[Auth Action] Signup Error:', error.message);
    return redirect(`/signup?error=${encodeURIComponent(error.message)}`);
  }

  console.log('[Auth Action] Signup successful. A confirmation email has been sent.');
  
  // On successful signup, we now redirect to the "check your email" page.
  return redirect(`/auth/confirm?email=${encodeURIComponent(email)}`);
}

export async function login(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const supabase = await createClient();

  console.log('[Auth Action] Attempting to log in user:', email);

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    console.error('[Auth Action] Login Error:', error.message);
    return redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }

  console.log('[Auth Action] Login successful for user:', email);

  // 2. Add this line to clear the cache before redirecting
  revalidatePath('/', 'layout');

  return redirect('/dashboard');
}

export async function logout() {
  const supabase = await createClient();
  // This securely signs out the user on the server
  await supabase.auth.signOut();
  
  // Redirect the user to the login page
  return redirect('/login');
}