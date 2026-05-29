import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { statusLabel, statusBadgeOverlayClass } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Heart, BookOpen, Clock, List } from "lucide-react";
import { RealtimeComments } from "@/components/comments/RealtimeComments";
import FavoriteButton from "@/components/FavoriteButton";

type BookGenre = {
  genres: {
    name: string;
    slug: string;
  };
};

export default async function BookDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Fetch book details
  const { data: book } = await supabase
    .from("books")
    .select(
      `
      *,
      author_id,
      profiles!author_id(display_name),
      book_genres(genres(name, slug))
    `,
    )
    .eq("slug", slug)
    .single();

  if (!book) {
    notFound();
  }

  let isFavorite = false;
  if (user) {
    const { data: favorite } = await supabase
      .from("favorites")
      .select("user_id")
      .eq("user_id", user.id)
      .eq("book_id", book.id)
      .maybeSingle();
    isFavorite = !!favorite;
  }

  // No 'draft' status exists anymore; all status checks are handled elsewhere.

  // Fetch chapters
  const { data: chapters } = await supabase
    .from("chapters")
    .select("id, chapter_number, title, created_at")
    .eq("book_id", book.id)
    .order("chapter_number", { ascending: false });

  const { data: initialComments } = await supabase
    .from("comments")
    .select("*, profiles(display_name, avatar_url)")
    .eq("book_id", book.id)
    .is("chapter_id", null)
    .order("created_at", { ascending: false });

  return (
    <div className="container mx-auto px-4 py-8 md:px-8">
      {/* Book Header */}
      <div className="mb-12 flex flex-col gap-8 md:flex-row">
        <div className="mx-auto w-60 shrink-0 md:mx-0 md:w-75">
          <div className="relative aspect-2/3 w-full overflow-hidden rounded-xl border bg-muted shadow-lg">
            {book.cover_image ? (
              <Image
                src={book.cover_image}
                alt={book.title}
                fill
                className="object-cover"
                priority
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <BookOpen className="h-16 w-16 text-muted-foreground" />
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col pt-2">
          <h1 className="mb-2 text-3xl font-bold md:text-5xl">{book.title}</h1>
          <p className="mb-6 text-lg text-muted-foreground">
            bởi {book.profiles?.display_name || "Tác giả không rõ"}
          </p>

          <div className="mb-6 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1 bg-secondary px-3 py-1 rounded-full">
              <span className="font-medium text-secondary-foreground">
                {statusLabel(book.status)}
              </span>
              <span className={statusBadgeOverlayClass(book.status)}>
                {statusLabel(book.status)}
              </span>
              <span>{book.favorite_count || 0} lượt thích</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>{new Date(book.updated_at).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="mb-8 grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-sm">
            <div className="flex gap-2">
              <span className="font-semibold min-w-20 text-muted-foreground">Tác giả:</span>
              <span className="font-medium">{book.original_author || ""}</span>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold min-w-20 text-muted-foreground">Họa sĩ:</span>
              <span className="font-medium">{book.illustrator || ""}</span>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold min-w-20 text-muted-foreground">Tên khác:</span>
              <span className="font-medium">{book.alt_titles || ""}</span>
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <span className="font-semibold min-w-20 text-muted-foreground">Thể loại:</span>
              <div className="flex flex-wrap gap-1.5 -mt-0.5">
                {book.book_genres && book.book_genres.length > 0 ? (
                  book.book_genres.map((bg: BookGenre) => (
                    <Link key={bg.genres.slug} href={`/genres/${bg.genres.slug}`}>
                      <span className="rounded border bg-muted/50 px-2 py-0.5 text-xs hover:bg-muted font-medium">
                        {bg.genres.name}
                      </span>
                    </Link>
                  ))
                ) : (
                  <span></span>
                )}
              </div>
            </div>
            <div className="flex gap-2 sm:col-span-2 flex-col sm:flex-row">
              <span className="font-semibold min-w-20 text-muted-foreground">Chú thích:</span>
              <span className="font-medium whitespace-pre-line leading-relaxed">{book.notes || ""}</span>
            </div>
          </div>

          <div className="mb-8 flex flex-col gap-4 sm:flex-row">
            {chapters && chapters.length > 0 ? (
              <>
                <Link
                  href={`/books/${slug}/${chapters[chapters.length - 1].chapter_number}`}
                >
                  <Button size="lg" className="w-full sm:w-auto h-12 px-8">
                    Đọc chương đầu tiên
                  </Button>
                </Link>
                <Link href={`/books/${slug}/${chapters[0].chapter_number}`}>
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto h-12 px-8"
                  >
                    Tiếp tục đọc
                  </Button>
                </Link>
              </>
            ) : (
              <Button size="lg" disabled className="h-12 px-8">
                Chưa có chương nào
              </Button>
            )}
            <FavoriteButton
              bookId={book.id}
              bookTitle={book.title}
              initialIsFavorite={isFavorite}
              hasUser={!!user}
            />
          </div>

          <div className="prose prose-sm dark:prose-invert max-w-none">
            <h3 className="text-xl font-semibold mb-2">Tóm tắt</h3>
            <p className="whitespace-pre-line text-muted-foreground leading-relaxed">
              {book.description || "Chưa có mô tả."}
            </p>
          </div>
        </div>
      </div>

      {/* Chapters List */}
      <div className="mb-12">
        <div className="mb-6 flex items-center gap-2 border-b pb-2">
          <List className="h-5 w-5" />
          <h2 className="text-2xl font-semibold">
            Danh sách chương ({chapters?.length || 0})
          </h2>
        </div>

        {chapters && chapters.length > 0 ? (
          <div className="grid gap-2">
            {chapters.map((chapter) => (
              <Link
                key={chapter.id}
                href={`/books/${slug}/${chapter.chapter_number}`}
              >
                <Card className="transition-colors hover:bg-accent hover:text-accent-foreground border-transparent bg-secondary/20">
                  <CardContent className="flex items-center justify-between p-4">
                    <div>
                      <span className="font-medium">
                        Chương {chapter.chapter_number}
                      </span>
                      {chapter.title && (
                        <span className="ml-2 text-muted-foreground">
                          - {chapter.title}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(chapter.created_at).toLocaleDateString()}
                    </span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            Chưa có chương nào được xuất bản.
          </div>
        )}
      </div>

      <RealtimeComments
        bookId={book.id}
        initialComments={initialComments || []}
      />
    </div>
  );
}
