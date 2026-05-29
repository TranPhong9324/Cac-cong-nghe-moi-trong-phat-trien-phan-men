import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Settings } from "lucide-react";
import { RealtimeComments } from "@/components/comments/RealtimeComments";

export default async function ReaderPage({
  params,
}: {
  params: { slug: string; chapter: string };
}) {
  const { slug, chapter } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Fetch book to get book_id
  const { data: book } = await supabase
    .from("books")
    .select("id, title, author_id, status")
    .eq("slug", slug)
    .single();

  if (!book) notFound();

  // No 'draft' status exists anymore; access controlled by policies.

  // Fetch current chapter
  const { data: currentChapter } = await supabase
    .from("chapters")
    .select("*")
    .eq("book_id", book.id)
    .eq("chapter_number", chapter)
    .single();

  if (!currentChapter) notFound();

  // Record recent read for authenticated users
  if (user) {
    try {
      await supabase.from("recent_reads").upsert(
        {
          user_id: user.id,
          book_id: book.id,
          chapter_id: currentChapter.id,
          chapter_number: currentChapter.chapter_number,
          last_read_at: new Date().toISOString(),
        },
        { onConflict: "user_id,book_id" },
      );
    } catch (err) {
      // non-fatal; don't block rendering
      console.warn("Failed to record recent read:", err);
    }
  }

  // Fetch previous chapter
  const { data: prevChapter } = await supabase
    .from("chapters")
    .select("chapter_number")
    .eq("book_id", book.id)
    .lt("chapter_number", chapter)
    .order("chapter_number", { ascending: false })
    .limit(1)
    .single();

  // Fetch next chapter
  const { data: nextChapter } = await supabase
    .from("chapters")
    .select("chapter_number")
    .eq("book_id", book.id)
    .gt("chapter_number", chapter)
    .order("chapter_number", { ascending: true })
    .limit(1)
    .single();

  // Fetch initial comments
  const { data: initialComments } = await supabase
    .from("comments")
    .select("*, profiles(display_name, avatar_url)")
    .eq("book_id", book.id)
    .eq("chapter_id", currentChapter.id)
    .order("created_at", { ascending: false });

  const paragraphs: string[] = ((currentChapter.content || "") as string)
    .split(/\n\s*\n+/)
    .map((paragraph: string) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 md:px-6 lg:px-8">
      <div className="mb-8 flex items-center justify-between border-b pb-4">
        <div>
          <Link
            href={`/books/${slug}`}
            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            {book.title}
          </Link>
          <h1 className="text-2xl font-bold">
            Chapter {currentChapter.chapter_number}
            {currentChapter.title ? `: ${currentChapter.title}` : ""}
          </h1>
        </div>
        <Button variant="ghost" size="icon" title="Reader Settings">
          <Settings className="h-5 w-5" />
        </Button>
      </div>

      <div className="space-y-6 text-[20px] leading-9 tracking-normal text-foreground">
        {paragraphs.length > 0 ? (
          paragraphs.map((paragraph: string, index: number) => (
            <p
              key={index}
              className="whitespace-pre-line break-words selection:bg-primary/30"
            >
              {paragraph}
            </p>
          ))
        ) : (
          <p className="whitespace-pre-line break-words selection:bg-primary/30">
            {currentChapter.content}
          </p>
        )}
      </div>

      <div className="mt-16 flex items-center justify-between border-t pt-8">
        {prevChapter ? (
          <Link href={`/books/${slug}/${prevChapter.chapter_number}`}>
            <Button variant="outline" className="gap-2">
              <ChevronLeft className="h-4 w-4" /> Previous
            </Button>
          </Link>
        ) : (
          <Button variant="outline" disabled className="gap-2">
            <ChevronLeft className="h-4 w-4" /> Previous
          </Button>
        )}

        <Link href={`/books/${slug}`}>
          <Button variant="ghost">Index</Button>
        </Link>

        {nextChapter ? (
          <Link href={`/books/${slug}/${nextChapter.chapter_number}`}>
            <Button variant="outline" className="gap-2">
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        ) : (
          <Button variant="outline" disabled className="gap-2">
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>

      <RealtimeComments
        bookId={book.id}
        chapterId={currentChapter.id}
        initialComments={initialComments || []}
      />
    </div>
  );
}
