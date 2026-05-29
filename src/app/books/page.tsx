import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { statusLabel, statusBadgeClass } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, Clock, Heart } from "lucide-react";

type BookItem = {
  id: string;
  slug: string;
  title: string;
  cover_image: string | null;
  description: string | null;
  status: string;
  favorite_count: number | null;
  updated_at: string;
  profiles: {
    display_name: string | null;
  } | null;
  chapters: {
    id: string;
    chapter_number: number;
  }[];
};

export default async function BooksPage({
  searchParams,
}: {
  searchParams?: { q?: string };
}) {
  const supabase = await createClient();
  const query = searchParams?.q?.trim() || "";

  let booksQuery = supabase
    .from("books")
    .select(
      "id, slug, title, cover_image, description, status, favorite_count, updated_at, author_id, profiles!author_id(display_name), chapters(id, chapter_number)",
    )
    .order("updated_at", { ascending: false });

  if (query) {
    booksQuery = booksQuery.ilike("title", `%${query}%`);
  }

  const { data: books } = await booksQuery;

  return (
    <div className="container mx-auto px-4 py-8 md:px-8">
      <section className="mb-10 overflow-hidden rounded-3xl border bg-linear-to-r from-primary/20 via-background to-secondary/30 p-6 md:p-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight md:text-5xl">
              Theo dõi truyện mới và đọc theo chương
            </h1>
            <p className="mt-4 max-w-xl text-sm text-muted-foreground md:text-base">
              Theo dõi những bộ truyện mới cập nhật, khám phá nội dung hấp dẫn
              và đọc liên tục theo từng chương.
            </p>
          </div>
          <form
            action="/books"
            method="get"
            className="flex w-full gap-2 md:max-w-md"
          >
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Tìm theo tiêu đề..."
              className="flex h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
            <Button type="submit">Tìm</Button>
          </form>
        </div>
      </section>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold md:text-2xl">
          {query ? `Kết quả cho “${query}”` : "Tất cả truyện đã xuất bản"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {books?.length || 0} truyện
        </p>
      </div>

      {books && books.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {(books as unknown as BookItem[]).map((book) => (
            <Link key={book.id} href={`/books/${book.slug}`}>
              <Card className="group overflow-hidden border-transparent bg-secondary/20 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10">
                <div className="relative aspect-2/3 w-full overflow-hidden bg-muted">
                  {book.cover_image ? (
                    <Image
                      src={book.cover_image}
                      alt={book.title}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-linear-to-br from-muted to-secondary">
                      <BookOpen className="h-12 w-12 text-muted-foreground" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs backdrop-blur-sm ${statusBadgeClass(book.status)}`}
                    >
                      {statusLabel(book.status)}
                    </span>
                  </div>
                </div>

                <CardContent className="flex h-full flex-col gap-4 p-4">
                  <div className="space-y-1">
                    <h3 className="line-clamp-2 text-lg font-semibold leading-tight">
                      {book.title}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      bởi {book.profiles?.display_name || "Tác giả không rõ"}
                    </p>
                  </div>

                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {book.description || "Chưa có mô tả."}
                  </p>

                  <div className="mt-auto flex items-center justify-between text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5" />
                      {book.favorite_count || 0}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(book.updated_at).toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed bg-muted/20 p-12 text-center">
          <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground/60" />
          <h3 className="text-xl font-semibold">
            Chưa có truyện nào được xuất bản
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Khi tác giả xuất bản truyện, nó sẽ xuất hiện ở đây để độc giả xem và
            đọc.
          </p>
        </div>
      )}
    </div>
  );
}
