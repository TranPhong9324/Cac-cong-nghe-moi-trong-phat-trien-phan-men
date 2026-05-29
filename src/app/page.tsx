import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function Home() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Fetch some books for the homepage
  const { data: books } = await supabase
    .from("books")
    .select("*, profiles!author_id(display_name)")
    // Include legacy 'ongoing' status for backward compatibility
    .in("status", ["published", "completed", "ongoing"])
    .order("created_at", { ascending: false })
    .limit(10);

  return (
    <div className="container mx-auto px-4 py-8 md:px-8">
      {/* Hero Section */}
      <section className="mb-16 rounded-3xl bg-linear-to-r from-primary/20 to-primary/5 px-6 py-16 text-center md:px-12 md:py-24">
        <h1 className="mb-4 text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
          Nơi những câu chuyện bắt đầu
        </h1>
        <p className="mx-auto mb-8 max-w-2xl text-lg text-muted-foreground sm:text-xl">
          Từ những bộ tiểu thuyết dịch kinh điển đến những thế giới kỳ ảo do
          chính tay bạn viết nên. Hãy cùng chúng tôi chia sẻ và lan tỏa niềm đam
          mê chữ nghĩa.
        </p>
        <div className="flex justify-center space-x-4">
          <Link href="/books">
            <Button size="lg" className="h-12 px-8 text-lg">
              Khám phá thư viện
            </Button>
          </Link>
          <Link href={user ? "/dashboard" : "/login"}>
            <Button variant="outline" size="lg" className="h-12 px-8 text-lg">
              Bắt đầu sáng tác
            </Button>
          </Link>
        </div>
      </section>

      {/* Recent Updates */}
      <section>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight">
            Truyện mới cập nhập
          </h2>
          <Link href="/books">
            <Button variant="ghost">Xem tất cả</Button>
          </Link>
        </div>

        {books && books.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {books.map((book) => (
              <Link key={book.id} href={`/books/${book.slug}`}>
                <Card className="group h-full overflow-hidden transition-all hover:scale-105 hover:shadow-lg hover:shadow-primary/20 border-transparent bg-secondary/30">
                  <div className="relative aspect-2/3 w-full overflow-hidden bg-muted">
                    {book.cover_image ? (
                      <Image
                        src={book.cover_image}
                        alt={book.title}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-muted">
                        <span className="text-muted-foreground">
                          Chưa có bìa
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  </div>
                  <CardContent className="p-3">
                    <h3
                      className="line-clamp-1 text-sm font-semibold transition-colors group-hover:text-primary"
                      title={book.title}
                    >
                      {book.title}
                    </h3>
                    <p className="line-clamp-1 text-xs text-muted-foreground">
                      {book.profiles?.display_name || "Tác giả không rõ"}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-muted-foreground">Chưa có truyện nào.</p>
            <p className="text-sm text-muted-foreground mt-2">
              Quay lại sau hoặc trở thành tác giả!
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
