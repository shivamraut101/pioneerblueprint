"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { signup } from "@/app/auth/actions";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";

// Separate client component for the signup form
function SignUpForm() {
  const searchParams = useSearchParams();
  const errorMessage = searchParams.get("error");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="p-8 rounded-2xl bg-white/5 border border-gray-700/50 backdrop-blur-sm shadow-lg">
      <form
        action={async (formData: FormData) => {
          setIsLoading(true);
          try {
            await signup(formData);
          } finally {
            setIsLoading(false);
          }
        }}
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-gray-200 font-medium text-sm" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className="w-full px-4 py-3 rounded-lg bg-gray-900/50 border border-gray-600/50 text-white focus:outline-none focus:ring-2 focus:ring-indigo-400 transition-colors duration-200 placeholder-gray-500"
              placeholder="Enter your email"
              required
              disabled={isLoading}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-gray-200 font-medium text-sm" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                minLength={6}
                className="w-full px-4 py-3 rounded-lg bg-gray-900/50 border border-gray-600/50 text-white focus:outline-none focus:ring-2 focus:ring-indigo-400 transition-colors duration-200 placeholder-gray-500"
                placeholder="Enter your password"
                required
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-200 transition-colors duration-200"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>
          <button
            type="submit"
            className="cta-button text-white font-semibold px-8 py-3 rounded-lg w-full mt-6 bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition-all duration-200 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isLoading}
            aria-busy={isLoading}
          >
            {isLoading ? (
              <>
                <svg
                  className="animate-spin h-5 w-5 mr-2 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8h8a8 8 0 01-8 8v-8H4z"
                  />
                </svg>
                Signing Up...
              </>
            ) : (
              "Sign Up"
            )}
          </button>

          {errorMessage && (
            <p className="mt-4 p-4 bg-red-900/30 text-red-200 border border-red-700/50 rounded-lg text-center text-sm">
              {errorMessage}
            </p>
          )}
        </div>
      </form>
      <p className="mt-6 text-center text-gray-400 text-sm">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors duration-200"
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
        <div className="text-center mb-10">
          <h1 className="text-4xl font-extrabold text-white tracking-tight">
            Create Your Blueprint
          </h1>
          <p className="text-gray-400 mt-3 text-base">
            Join the next wave of strategic creators.
          </p>
        </div>
        <Suspense fallback={<div className="text-gray-400 text-center">Loading...</div>}>
          <SignUpForm />
        </Suspense>
      </div>
    </div>
  );
}