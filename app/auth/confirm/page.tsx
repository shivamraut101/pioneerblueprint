import { EnvelopeIcon } from '@heroicons/react/24/solid';

// Align with PageProps interface
export default async function AuthConfirmPage({
  searchParams,
}: {
  searchParams?: Promise<{ email: string }>;
}) {
  // Resolve the email from the Promise or handle undefined
  const emailData = await searchParams ?? { email: '' };
  const email = emailData.email;

  return (
    <div className="bg-[#050816] min-h-screen text-[#e5e7eb] flex items-center justify-center p-4">
      <div className="w-full max-w-md text-center">
        <div className="p-8 rounded-2xl bg-white/5 border border-gray-700">
          <EnvelopeIcon className="w-16 h-16 mx-auto text-purple-400" />
          <h1 className="text-3xl font-extrabold text-white mt-6">Confirm Your Email</h1>
          <p className="text-gray-400 mt-4">
            We&apos;ve sent a confirmation link to
            <span className="font-bold text-white mx-1">
              {email ? decodeURIComponent(email) : 'your email address'}
            </span>.
            Please click the link to complete your sign-up.
          </p>
          <p className="text-sm text-gray-500 mt-6">You can close this tab.</p>
        </div>
      </div>
    </div>
  );
}