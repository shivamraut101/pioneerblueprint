import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Workspace } from "@/components/Workspace";

export default async function ContentWorkspacePage({
  params,
}: {
  params: { contentId: string };
}) {
  const { contentId } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { redirect('/login'); }

  // Fetch the specific piece of content the user wants to work on.
  const { data: content, error } = await supabase
    .from('generated_content')
    .select('*')
    // Now we use the 'contentId' constant instead of accessing 'params.contentId' here.
    .eq('id', contentId) 
    .eq('user_id', user.id) // Security check
    .single();

  if (error || !content) {
    // If content not found or doesn't belong to the user, redirect.
    console.error(`Error fetching content for id: ${contentId}`, error);
    return redirect('/my-content');
  }

  // We pass the fetched content to the interactive client component.
  return <Workspace initialContent={content} />;
}