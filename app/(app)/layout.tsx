import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { UserIcon, SparklesIcon } from '@heroicons/react/24/solid';
import Link from "next/link";

// This layout component will wrap all pages inside the (app) group.
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Protect the entire app group. If no user, redirect to login.
  if (!user) {
    redirect('/login');
  }

  return (
    <div className="bg-[#050816] min-h-screen text-[#e5e7eb] flex">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-black/30 p-6 border-r border-gray-800 flex-shrink-0 hidden md:flex flex-col">
        <div className="text-2xl font-bold mb-10">
            <Link href="/dashboard">
              <span className="text-white">Pioneer</span><span className="text-indigo-400">Blueprint</span>
            </Link>
        </div>
        <nav className="flex flex-col gap-4">
            <Link href="/dashboard" className="flex items-center gap-3 p-2 rounded-md hover:bg-white/10 transition-colors">
                <UserIcon className="w-5 h-5" />
                <span>Dashboard</span>
            </Link>
            <Link href="/content-lab" className="flex items-center gap-3 p-2 rounded-md hover:bg-white/10 transition-colors">
                <SparklesIcon className="w-5 h-5" />
                <span>AI Content Lab</span>
            </Link>
            {/* Future links can be added here */}
        </nav>
        <div className="mt-auto">
            <div className="text-sm text-gray-400">{user.email}</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-12 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}