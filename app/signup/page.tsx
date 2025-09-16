"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { signup } from "@/app/auth/actions";
import Link from "next/link";

// Separate client component for the signup form
function SignUpForm() {
  const searchParams = useSearchParams();
  const errorMessage = searchParams.get("error");

  return (
    <div className="p-8 rounded-2xl bg-white/5 border border-gray-700">
      <form action={signup}>
        <div className="flex flex-col gap-4">
          <label className="text-gray-300 font-medium" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className="w-full px-4 py-3 rounded-lg bg-gray-900 border border-gray-600 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
          <label className="text-gray-300 font-medium" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            minLength={6}
            className="w-full px-4 py-3 rounded-lg bg-gray-900 border border-gray-600 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
          <button
            type="submit"
            className="cta-button text-white font-semibold px-8 py-3 rounded-lg w-full mt-4 bg-indigo-600 hover:bg-indigo-700"
          >
            Sign Up
          </button>

          {errorMessage && (
            <p className="mt-4 p-4 bg-red-900/50 text-red-300 border border-red-700 rounded-lg text-center">
              {errorMessage}
            </p>
          )}
        </div>
      </form>
      <p className="mt-4 text-center text-gray-400">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-indigo-500 hover:text-indigo-400 font-medium"
        >
          Log In
        </Link>
      </p>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <div className="bg-[#050816] min-h-screen text-[#e5e7eb] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-white">
            Create Your Blueprint
          </h1>
          <p className="text-gray-400 mt-2">
            Join the next wave of strategic creators.
          </p>
        </div>
        {/* Wrap the component using useSearchParams in Suspense */}
        <Suspense fallback={<div>Loading...</div>}>
          <SignUpForm />
        </Suspense>
      </div>
    </div>
  );
}