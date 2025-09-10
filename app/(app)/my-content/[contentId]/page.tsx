import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Workspace } from "@/components/Workspace"; // We will create this client component next

// This is a Server Component that fetches the initial data for the workspace.
export default async function ContentWorkspacePage({
  params,
}: {
  params: { contentId: string };
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { redirect('/login'); }

  // Fetch the specific piece of content the user wants to work on.
  const { data: content } = await supabase
    .from('generated_content')
    .select('*')
    .eq('id', params.contentId)
    .eq('user_id', user.id) // Security check
    .single();

  if (!content) {
    // If content not found or doesn't belong to the user, redirect.
    return redirect('/my-content');
  }

  // We pass the fetched content to the interactive client component.
  return <Workspace initialContent={content} />;
}