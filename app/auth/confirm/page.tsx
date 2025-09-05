import { EnvelopeIcon } from '@heroicons/react/24/solid';

export default function AuthConfirmPage() {
  return (
    <div className="bg-[#050816] min-h-screen text-[#e5e7eb] flex items-center justify-center p-4">
      <div className="w-full max-w-md text-center">
        <div className="p-8 rounded-2xl bg-white/5 border border-gray-700">
            <EnvelopeIcon className="w-16 h-16 mx-auto text-purple-400" />
            <h1 className="text-3xl font-extrabold text-white mt-6">Confirm Your Email</h1>
            <p className="text-gray-400 mt-4">
                We&apos;ve sent a confirmation link to your email address. Please click the link to complete your sign-up.
            </p>
            <p className="text-sm text-gray-500 mt-6">
                You can close this tab.
            </p>
        </div>
      </div>
    </div>
  );
}
