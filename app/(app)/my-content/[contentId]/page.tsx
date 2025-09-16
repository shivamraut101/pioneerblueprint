import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Workspace } from "@/components/Workspace";

// Define the props type explicitly to handle the Promise
type ContentWorkspacePageProps = {
  params: Promise<{ contentId: string }>;
};

export default async function ContentWorkspacePage({ params }: ContentWorkspacePageProps) {
  // Resolve the params Promise to get the contentId
  const { contentId } = await params;

  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect('/login');
  }

  // Runtime check for safety
  if (!contentId || typeof contentId !== 'string') {
    console.error("Invalid or missing contentId param");
    return redirect('/my-content');
  }

  const { data: content, error } = await supabase
    .from('generated_content')
    .select('*')
    .eq('id', contentId)
    .eq('user_id', user.id)
    .single();

  if (error || !content) {
    console.error(`Error fetching content for id: ${contentId}`, error);
    return redirect('/my-content');
  }

  return <Workspace initialContent={content} />;
}