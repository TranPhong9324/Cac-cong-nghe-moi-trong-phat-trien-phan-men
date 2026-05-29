import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import FavoriteRemoveButton from "@/components/FavoriteRemoveButton";

export default async function FavoritesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: favorites } = await supabase
    .from("favorites")
    .select("book_id, created_at, books(id, title, slug, cover_image)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const bookIds = (favorites || []).map((f: any) => f.book_id);

  const { data: chapters } = await supabase
    .from("chapters")
    .select("id, book_id, chapter_number, title, created_at")
    .in("book_id", bookIds)
    .order("created_at", { ascending: false });

  // group chapters by book and compute latest chapter
  const chaptersByBook: Record<string, any[]> = {};
  (chapters || []).forEach((c: any) => {
    chaptersByBook[c.book_id] = chaptersByBook[c.book_id] || [];
    chaptersByBook[c.book_id].push(c);
  });

  const rows = (favorites || []).map((f: any) => {
    const book = f.books;
    const chs = chaptersByBook[f.book_id] || [];
    const latest = chs.length > 0 ? chs[0] : null;
    return {
      id: book.id,
      title: book.title,
      slug: book.slug,
      cover: book.cover_image,
      latestTitle: latest ? latest.title : "Mở đầu",
      latestChapterNumber: latest ? latest.chapter_number : 1,
      latestBadgeText: latest
        ? `${latest.title} · Ch ${latest.chapter_number}`
        : `Mở đầu · Ch 1`,
    };
  });

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-6xl">
      <h1 className="text-3xl font-bold mb-6">Yêu thích của tôi</h1>
      <div className="space-y-4">
        <div className="mb-3 px-2">
          <div className="text-sm font-medium text-muted-foreground">
            Tên truyện
          </div>
        </div>
        {rows.map((r) => (
          <div
            key={r.id}
            className="group flex items-center justify-between gap-4 rounded-lg border bg-card p-4 shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md"
          >
            <Link
              href={`/books/${r.slug}`}
              className="flex items-center gap-4 min-w-0"
            >
              <div className="h-20 w-14 flex-shrink-0 overflow-hidden rounded-md shadow-sm bg-muted">
                {r.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={r.cover}
                    alt={r.title}
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-lg leading-tight line-clamp-1">
                  {r.title}
                </div>
              </div>
            </Link>

            <div className="flex items-center gap-4">
              <Link
                href={`/books/${r.slug}/${r.latestChapterNumber}`}
                className="inline-block rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700 hover:bg-slate-200"
              >
                {r.latestBadgeText}
              </Link>

              <div className="ml-2">
                <FavoriteRemoveButton bookId={r.id} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
