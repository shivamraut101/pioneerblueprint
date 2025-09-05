"use server";

import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';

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
      // This option tells Supabase where to send the user after they click the confirmation link in their email.
      // Our new callback route at 'app/auth/callback/route.ts' will handle it from there.
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    console.error('[Auth Action] Signup Error:', error.message);
    return redirect(`/signup?error=${encodeURIComponent(error.message)}`);
  }

  console.log('[Auth Action] Signup successful. A confirmation email has been sent.');
  
  // On successful signup, we now redirect to the "check your email" page.
  return redirect('/auth/confirm');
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
  return redirect('/dashboard');
}