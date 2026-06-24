import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  SparklesIcon,
  DocumentTextIcon,
  Cog6ToothIcon,
  // BanknotesIcon,
} from "@heroicons/react/24/solid";
import Link from "next/link";
import { Inter } from "next/font/google";
import { Button } from "@/components/ui/button"; // Import Button
import { logout } from "@/app/auth/actions"; // Import our new logout action
import { LogOut, Zap, Compass } from "lucide-react"; // Import a nice icon

const inter = Inter({ subsets: ["latin"] });

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Onboarding gate: every (app) page requires a Founder OS model row. A new user
  // has none → route them through onboarding (which creates it). This replaces the
  // old per-page profiles check that infinite-looped against a non-existent table.
  const { data: founderRow } = await supabase
    .from("founder_model")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (!founderRow) {
    redirect("/onboarding");
  }

  return (
    <div
      className={`${inter.className} bg-[#0A0F1E] min-h-screen text-[#e5e7eb] flex`}
    >
      <aside className="w-64 bg-black/30 p-6 border-r border-gray-800 flex-shrink-0 hidden md:flex flex-col">
        <div className="text-2xl font-bold mb-10">
          <Link href="/founder">
            <span className="text-white">Pioneer</span>
            <span className="text-indigo-400">Blueprint</span>
          </Link>
        </div>
        <nav className="flex flex-col gap-4">
          <Link
            href="/founder"
            className="flex items-center gap-3 p-2 rounded-md hover:bg-white/10 transition-colors"
          >
            <Compass className="w-5 h-5" />
            <span>Founder OS</span>
          </Link>
          <Link
            href="/content-lab"
            className="flex items-center gap-3 p-2 rounded-md hover:bg-white/10 transition-colors"
          >
            <SparklesIcon className="w-5 h-5" />
            <span>AI Content Lab</span>
          </Link>
          <Link
            href="/my-content"
            className="flex items-center gap-3 p-2 rounded-md hover:bg-white/10 transition-colors"
          >
            <DocumentTextIcon className="w-5 h-5" />
            <span>My Content</span>
          </Link>
          {/* <Link href="/sponsorship-hub" className="flex items-center gap-3 p-2 rounded-md hover:bg-white/10 transition-colors"><BanknotesIcon className="w-5 h-5" /><span>Sponsorship Hub</span></Link> */}
          <Link
            href="/ecg-strategy"
            className="flex items-center gap-3 p-2 rounded-md hover:bg-white/10 transition-colors"
          >
            <Zap className="w-5 h-5" />
            <span>ECG Strategy</span>
          </Link>
          <Link
            href="/settings"
            className="flex items-center gap-3 p-2 rounded-md hover:bg-white/10 transition-colors"
          >
            <Cog6ToothIcon className="w-5 h-5" />
            <span>Settings</span>
          </Link>
        </nav>

        {/* --- UPDATED FOOTER SECTION WITH LOGOUT BUTTON --- */}
        <div className="mt-auto">
          <div className="text-sm text-gray-400 mb-4 truncate">
            {user.email}
          </div>
          <form action={logout}>
            <Button
              variant="outline"
              className="w-full justify-start text-left text-black"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Log Out
            </Button>
          </form>
        </div>
      </aside>
      <main className="flex-1 p-6 md:p-12 overflow-y-auto">{children}</main>
    </div>
  );
}
