"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ScrollArea } from "@/components/ui/scroll-area";

type SidebarDiscussion = {
  id: string;
  title: string;
  category: string | null;
  comments_count: number | null;
  views: number | null;
  last_posted_at: string | null;
  books: {
    title: string;
    slug: string;
  } | null;
};

type RecentlyReadBook = {
  id: string;
  slug: string;
  title: string;
  updated_at: string;
  chapters: { id: string }[] | null;
};

type RecentComment = {
  id: string;
  content: string;
  created_at: string;
  books: {
    title: string;
    slug: string;
  } | null;
  profiles: {
    display_name: string | null;
  } | null;
};

// map discussion category slugs to Vietnamese labels
function categoryLabel(slug: string | null) {
  if (!slug) return "Thảo luận";
  switch (slug) {
    case "thong-bao":
    case "thong-bao":
      return "Thông báo";
    case "tin-tuc":
      return "Tin tức";
    case "hoi-dap":
      return "Hỏi đáp";
    case "thao-luan":
      return "Thảo luận";
    default:
      // If already human-readable, capitalize first letter
      return slug.charAt(0).toUpperCase() + slug.slice(1);
  }
}

function formatRelativeTime(value: string) {
  const minutes = Math.max(
    1,
    Math.round((Date.now() - new Date(value).getTime()) / 60000),
  );
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} giờ`;
  const days = Math.round(hours / 24);
  return `${days} ngày`;
}

export function SidebarClient({
  initialDiscussionThreads,
  initialRecentBooks,
  initialRecentComments,
  initialIsAuthenticated,
}: {
  initialDiscussionThreads: SidebarDiscussion[];
  initialRecentBooks: RecentlyReadBook[] | null;
  initialRecentComments: RecentComment[];
  initialIsAuthenticated: boolean;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [discussionThreads, setDiscussionThreads] = useState<
    SidebarDiscussion[]
  >(initialDiscussionThreads);
  const [recentBooks, setRecentBooks] = useState<RecentlyReadBook[] | null>(
    initialRecentBooks,
  );
  const [recentComments, setRecentComments] = useState<RecentComment[]>(
    initialRecentComments,
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    initialIsAuthenticated,
  );

  useEffect(() => {
    let mounted = true;

    const loadSidebarData = async () => {
      const [discussionsResult, commentsResult] = await Promise.all([
        supabase
          .from("discussions")
          .select(
            "id, title, category, comments_count, views, last_posted_at, books(title, slug)",
          )
          .order("last_posted_at", { ascending: false })
          .limit(5),
        supabase
          .from("comments")
          .select(
            "id, content, created_at, books(title, slug), profiles(display_name)",
          )
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

      if (!mounted) return;

      if (discussionsResult.data) setDiscussionThreads(discussionsResult.data);
      if (commentsResult.data) setRecentComments(commentsResult.data);

      // Determine auth and load per-user recent reads when authenticated
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setIsAuthenticated(Boolean(user));
      if (user) {
        const { data: rr } = await supabase
          .from("recent_reads")
          .select(
            "book_id, chapter_number, last_read_at, books(id, slug, title, updated_at, chapters(id))",
          )
          .eq("user_id", user.id)
          .order("last_read_at", { ascending: false })
          .limit(5);
        setRecentBooks(rr || []);
      } else {
        setRecentBooks(null);
      }
    };

    loadSidebarData();

    const channel = supabase
      .channel("sidebar-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "discussions" },
        loadSidebarData,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "discussion_comments" },
        loadSidebarData,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "books" },
        loadSidebarData,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comments" },
        loadSidebarData,
      )

      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  return (
    <ScrollArea className="flex-1 overflow-auto py-2">
      <div className="space-y-6 px-4 pb-6 text-sm lg:px-4">
        <section id="thao-luan">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold text-foreground">Thảo luận</h3>
            <span className="text-xs text-muted-foreground">Mới nhất</span>
          </div>
          <div className="space-y-2">
            {discussionThreads.length > 0 ? (
              discussionThreads.map((discussion) => (
                <Link
                  key={discussion.id}
                  href={`/thao-luan/${discussion.id}`}
                  className="block rounded-lg border border-transparent px-3 py-2 transition-colors hover:border-accent hover:bg-accent/40"
                >
                  <div className="truncate font-medium text-foreground">
                    {discussion.title}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{categoryLabel(discussion.category)}</span>
                    <span>
                      {discussion.last_posted_at
                        ? formatRelativeTime(discussion.last_posted_at)
                        : "-"}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-xs text-muted-foreground">
                    {discussion.books?.title || "Chưa gắn với truyện"}
                  </div>
                </Link>
              ))
            ) : (
              <div className="rounded-lg border border-dashed px-3 py-3 text-xs text-muted-foreground">
                Chưa có mục thảo luận.
              </div>
            )}
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold text-foreground">Truyện vừa đọc</h3>
            <span className="text-xs text-muted-foreground">Gần đây</span>
          </div>
          <div className="space-y-2">
            {isAuthenticated ? (
              recentBooks && recentBooks.length > 0 ? (
                recentBooks.map((item) => {
                  const b: any = (item as any).books
                    ? (item as any).books
                    : item;
                  const chapterNumber = (item as any).chapter_number;
                  return (
                    <Link
                      key={b.id}
                      href={`/books/${b.slug}`}
                      className="block rounded-lg border border-transparent px-3 py-2 transition-colors hover:border-accent hover:bg-accent/40"
                    >
                      <div className="truncate font-medium text-foreground">
                        {b.title}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {chapterNumber
                          ? `Chương ${chapterNumber} · ${formatRelativeTime((item as any).last_read_at || b.updated_at)}`
                          : `${b.chapters?.length || 0} chương · ${formatRelativeTime(b.updated_at)}`}
                      </div>
                    </Link>
                  );
                })
              ) : (
                <div className="rounded-lg border border-dashed px-3 py-3 text-xs text-muted-foreground">
                  Chưa có truyện nào gần đây.
                </div>
              )
            ) : (
              <div className="rounded-lg border border-dashed px-3 py-3 text-xs text-muted-foreground">
                <Link href="/login" className="text-primary hover:underline">
                  Đăng nhập
                </Link>{" "}
                để xem truyện vừa đọc của bạn.
              </div>
            )}
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold text-foreground">Bình luận gần đây</h3>
            <span className="text-xs text-muted-foreground">Mới đăng</span>
          </div>
          <div className="space-y-2">
            {recentComments.length > 0 ? (
              recentComments.map((comment) => (
                <Link
                  key={comment.id}
                  href={
                    comment.books ? `/books/${comment.books.slug}` : "/books"
                  }
                  className="block rounded-lg border border-transparent px-3 py-2 transition-colors hover:border-accent hover:bg-accent/40"
                >
                  <div className="line-clamp-2 text-sm text-foreground">
                    {comment.content}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{comment.profiles?.display_name || "Ẩn danh"}</span>
                    <span>{formatRelativeTime(comment.created_at)}</span>
                  </div>
                  {comment.books && (
                    <div className="mt-1 truncate text-xs text-muted-foreground">
                      {comment.books.title}
                    </div>
                  )}
                </Link>
              ))
            ) : (
              <div className="rounded-lg border border-dashed px-3 py-3 text-xs text-muted-foreground">
                Chưa có bình luận gần đây.
              </div>
            )}
          </div>
        </section>

        {/* genres section removed per request */}
      </div>
    </ScrollArea>
  );
}
