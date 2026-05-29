"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type CommentItem = {
  id: string;
  discussion_id: string;
  author_id: string | null;
  content: string;
  created_at: string;
  profiles?: {
    display_name: string | null;
    avatar_url: string | null;
  } | null;
};

export function RealtimeDiscussionComments({
  discussionId,
  initialComments = [],
}: {
  discussionId: string;
  initialComments?: CommentItem[];
}) {
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [content, setContent] = useState("");
  const [user, setUser] = useState<{ id: string } | null>(null);

  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));

    const channel = supabase
      .channel(`discussion-comments-${discussionId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "discussion_comments",
          filter: `discussion_id=eq.${discussionId}`,
        },
        async (payload) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("display_name, avatar_url")
            .eq("id", payload.new.author_id)
            .single();

          setComments((current) => [
            {
              ...(payload.new as CommentItem),
              profiles: profile,
            },
            ...current,
          ]);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [discussionId, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !user) return;

    const { error } = await supabase.from("discussion_comments").insert({
      discussion_id: discussionId,
      author_id: user.id,
      content: content.trim(),
    });

    if (!error) setContent("");
  };

  return (
    <div className="mt-8 space-y-4 border-t pt-6">
      <h3 className="text-xl font-semibold">
        {comments.length} Bình luận
      </h3>

      {user ? (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Viết bình luận của bạn..."
            className="min-h-32 w-full rounded-md border border-input bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="flex justify-end">
            <Button type="submit">Đăng bình luận</Button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
          Vui lòng <a href="/login" className="underline">đăng nhập</a> để bình luận.
        </div>
      )}

      <div className="space-y-3">
        {comments.length > 0 ? (
          comments.map((comment) => (
            <Card key={comment.id} className="border-sky-200 bg-white">
              <CardContent className="p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-emerald-700">
                      {comment.profiles?.display_name || "Ẩn danh"}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(comment.created_at).toLocaleDateString("vi-VN", {
                      day: "numeric",
                      month: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-sm leading-6 text-foreground">
                  {comment.content}
                </p>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ ý kiến.
          </div>
        )}
      </div>
    </div>
  );
}
