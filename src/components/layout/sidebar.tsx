import { createClient } from "@/lib/supabase/server";
import { SidebarClient } from "@/components/layout/sidebar-client";

export async function Sidebar() {
  const supabase = await createClient();

  const [discussionsResult, booksResult, commentsResult] = await Promise.all([
    supabase
      .from("discussions")
      .select(
        "id, title, category, comments_count, views, last_posted_at, books(title, slug)",
      )
      .order("last_posted_at", { ascending: false })
      .limit(5),
    // placeholder for booksResult; replaced below depending on auth
    supabase.from("books").select("id").limit(0),
    supabase
      .from("comments")
      .select(
        "id, content, created_at, books(title, slug), profiles(display_name)",
      )
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  // If user is authenticated, fetch their recent reads (join to books), otherwise fetch global recent books
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let recentBooksData = null;
  const isAuthenticated = Boolean(user);
  if (isAuthenticated) {
    const { data } = await supabase
      .from("recent_reads")
      .select(
        "book_id, chapter_number, last_read_at, books(id, slug, title, updated_at, chapters(id))",
      )
      .eq("user_id", user.id)
      .order("last_read_at", { ascending: false })
      .limit(5);
    recentBooksData = data;
  } else {
    // Do not provide global recent books when unauthenticated; show login prompt instead
    recentBooksData = null;
  }

  return (
    <div
      id="danh-sach"
      className="hidden w-72 shrink-0 border-r bg-background md:block"
    >
      <div className="flex h-full flex-col gap-2">
        <SidebarClient
          initialDiscussionThreads={(discussionsResult.data || []) as any}
          initialRecentBooks={(recentBooksData || null) as any}
          initialIsAuthenticated={isAuthenticated}
          initialRecentComments={(commentsResult.data || []) as any}
        />
      </div>
    </div>
  );
}
