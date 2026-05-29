"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

type ProfileInfo = {
  display_name: string | null;
  avatar_url: string | null;
};

type CommentItem = {
  id: string;
  author_id: string;
  content: string;
  created_at: string;
  profiles?: ProfileInfo | null;
};

export function RealtimeComments({
  bookId,
  chapterId = null,
  initialComments = [],
}: {
  bookId: string;
  chapterId?: string | null;
  initialComments?: CommentItem[];
}) {
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [newComment, setNewComment] = useState("");
  const [user, setUser] = useState<{ id: string } | null>(null);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));

    const channel = supabase
      .channel("realtime comments")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "comments",
          filter: `book_id=eq.${bookId}${chapterId ? `&chapter_id=eq.${chapterId}` : ""}`,
        },
        async (payload) => {
          // Fetch the profile for the new comment
          const { data: profile } = await supabase
            .from("profiles")
            .select("display_name, avatar_url")
            .eq("id", payload.new.author_id)
            .single();

          const newCommentWithProfile: CommentItem = {
            id: payload.new.id,
            author_id: payload.new.author_id,
            content: payload.new.content,
            created_at: payload.new.created_at,
            profiles: profile,
          };

          setComments((current) => [newCommentWithProfile, ...current]);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [bookId, chapterId, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;

    const { error } = await supabase.from("comments").insert({
      book_id: bookId,
      chapter_id: chapterId,
      author_id: user.id,
      content: newComment.trim(),
    });

    if (!error) {
      setNewComment("");
    }
  };

  return (
    <div className="mt-12 space-y-6 border-t pt-8">
      <h3 className="text-2xl font-semibold">Bình luận</h3>

      {user ? (
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Thêm bình luận..."
            className="flex-1"
          />
          <Button type="submit">Đăng</Button>
        </form>
      ) : (
        <div className="rounded-md bg-muted p-4 text-center text-sm text-muted-foreground">
          Vui lòng{" "}
          <a href="/login" className="underline hover:text-primary">
            đăng nhập
          </a>{" "}
          để lại bình luận.
        </div>
      )}

      <div className="space-y-4">
        {comments.length > 0 ? (
          comments.map((comment) => (
            <Card key={comment.id} className="bg-secondary/20">
              <CardContent className="p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-semibold">
                    {comment.profiles?.display_name || "Ẩn danh"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(comment.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
              </CardContent>
            </Card>
          ))
        ) : (
          <p className="text-center text-sm text-muted-foreground">
            Chưa có bình luận. Hãy là người đầu tiên chia sẻ suy nghĩ của bạn!
          </p>
        )}
      </div>
    </div>
  );
}
