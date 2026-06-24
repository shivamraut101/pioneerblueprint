import { redirect } from "next/navigation";
import { Workspace } from "@/components/Workspace";
import { getContentPiece } from "@/lib/actions/founder/model";

// Define the props type explicitly to handle the Promise
type ContentWorkspacePageProps = {
  params: Promise<{ contentId: string }>;
};

export default async function ContentWorkspacePage({ params }: ContentWorkspacePageProps) {
  // Resolve the params Promise to get the contentId
  const { contentId } = await params;

  // Runtime check for safety
  if (!contentId || typeof contentId !== "string") {
    return redirect("/my-content");
  }

  // getContentPiece is scoped to the logged-in user (RLS + user check) and
  // returns null when the piece does not exist or is not theirs.
  const { data: content, error } = await getContentPiece(contentId);

  if (error || !content) {
    return redirect("/my-content");
  }

  return <Workspace initialContent={content} />;
}
