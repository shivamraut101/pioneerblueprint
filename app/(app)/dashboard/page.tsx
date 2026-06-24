import { redirect } from "next/navigation";

// The dashboard has merged into the Founder OS cockpit. Keep the route as a
// redirect so existing links/bookmarks still land somewhere sensible.
export default function DashboardPage() {
  redirect("/founder");
}
