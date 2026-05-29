import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { BookOpen, Home, MessageCircle, Pin } from "lucide-react";
import { RealtimeDiscussionComments } from "@/components/comments/RealtimeDiscussionComments";

function formatRelative(dateStr?: string | null) {
  if (!dateStr) return "-";
  const diff = Date.now() - new Date(dateStr).getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `${sec} giây trước`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} phút trước`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} giờ trước`;
  const day = Math.floor(hr / 24);
  return `${day} ngày trước`;
}

function categoryLabel(category?: string | null) {
  switch (category) {
    case "thong-bao":
      return "Thông báo";
    case "tin-tuc":
      return "Tin tức";
    case "hoi-dap":
      return "Hỏi đáp";
    case "thao-luan":
      return "Thảo luận";
    default:
      return category || "Thảo luận";
  }
}

export default async function DiscussionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: discussion } = await supabase
    .from("discussions")
    .select(
      `
      id,
      title,
      content,
      category,
      book_id,
      is_pinned,
      comments_count,
      views,
      created_at,
      last_posted_at,
      author_id,
      profiles:author_id ( display_name, avatar_url )
    `,
    )
    .eq("id", id)
    .single();

  if (!discussion) {
    notFound();
  }

  const { data: linkedBook } = discussion.book_id
    ? await supabase
        .from("books")
        .select("id, title, slug")
        .eq("id", discussion.book_id)
        .single()
    : { data: null };

  const { data: initialComments } = await supabase
    .from("discussion_comments")
    .select("*, profiles(display_name, avatar_url)")
    .eq("discussion_id", discussion.id)
    .order("created_at", { ascending: false });

  const authorProfile = discussion.profiles?.[0] || null;
  const authorName = authorProfile?.display_name || "Ẩn danh";

  return (
    <div className="container mx-auto px-4 py-6 md:px-8">
      <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link
          href="/"
          className="inline-flex items-center gap-1 hover:text-primary"
        >
          <Home className="h-4 w-4" />
          Trang chủ
        </Link>
        <span>/</span>
        <Link href="/thao-luan" className="hover:text-primary">
          Thảo luận
        </Link>
      </div>

      <div className="mb-6 overflow-hidden rounded-2xl border bg-background shadow-sm">
        <div className="border-b bg-muted/20 px-6 py-4">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-bold md:text-3xl">
              Thảo luận / Bài viết
            </h1>
            <Link
              href="/thao-luan/create"
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <span className="text-lg leading-none">+</span> Thêm bài viết
            </Link>
          </div>
        </div>

        <div className="px-6 py-5 md:px-10">
          <div className="mb-5 flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
              <Pin className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-bold text-foreground">
                  {discussion.title}
                </h2>
                {discussion.is_pinned ? (
                  <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-600">
                    Ghim
                  </span>
                ) : null}
                <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
                  {categoryLabel(discussion.category)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <div className="inline-flex items-center gap-2 rounded-full bg-muted/50 px-3 py-1">
                  <div className="h-8 w-8 overflow-hidden rounded-full bg-sky-200">
                    {authorProfile?.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={authorProfile.avatar_url}
                        alt={authorName}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="leading-tight">
                    <div className="font-semibold text-foreground">
                      {authorName}
                    </div>
                    <div className="text-xs">
                      {formatRelative(discussion.created_at)}
                    </div>
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 rounded-full bg-muted/50 px-3 py-1">
                  <MessageCircle className="h-4 w-4" />
                  {discussion.comments_count ?? 0} bình luận
                </div>

                <div className="inline-flex items-center gap-2 rounded-full bg-muted/50 px-3 py-1">
                  <BookOpen className="h-4 w-4" />
                  {discussion.views ?? 0} lượt xem
                </div>
              </div>
            </div>
          </div>

          <Card className="border-slate-200 bg-white/90">
            <CardContent className="p-5 md:p-6">
              <div className="whitespace-pre-wrap leading-7 text-foreground">
                {discussion.content}
              </div>

              {linkedBook ? (
                <div className="mt-5 rounded-xl border bg-amber-50 p-4 text-sm text-amber-900">
                  <div className="font-semibold">Gắn với truyện</div>
                  <Link
                    href={`/books/${linkedBook.slug}`}
                    className="mt-1 inline-flex text-blue-700 underline"
                  >
                    {linkedBook.title}
                  </Link>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <RealtimeDiscussionComments
            discussionId={discussion.id}
            initialComments={initialComments || []}
          />
        </div>
      </div>
    </div>
  );
}
