"use client";

import { useSearchParams } from 'next/navigation';
// 1. Import the server action directly
import { login } from '@/app/auth/actions';

export default function LoginPage() {
  const searchParams = useSearchParams();
  const errorMessage = searchParams.get('error');

  return (
    <div className="bg-[#050816] min-h-screen text-[#e5e7eb] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-white">Welcome Back</h1>
          <p className="text-gray-400 mt-2">Log in to access your strategic blueprint.</p>
        </div>
        <div className="p-8 rounded-2xl bg-white/5 border border-gray-700">
          {/* 2. Pass the imported 'login' function to the 'action' prop */}
          <form action={login}>
            <div className="flex flex-col gap-4">
              <label className="text-gray-300 font-medium" htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                className="w-full px-4 py-3 rounded-lg bg-gray-900 border border-gray-600 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
              <label className="text-gray-300 font-medium" htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                className="w-full px-4 py-3 rounded-lg bg-gray-900 border border-gray-600 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
              <button
                type="submit"
                className="cta-button text-white font-semibold px-8 py-3 rounded-lg w-full mt-4"
              >
                Log In
              </button>

              {errorMessage && (
                <p className="mt-4 p-4 bg-red-900/50 text-red-300 border border-red-700 rounded-lg text-center">
                  {errorMessage}
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}