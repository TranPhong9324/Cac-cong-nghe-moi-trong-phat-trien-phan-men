import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { statusLabel, statusBadgeClass } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Settings, BookOpen } from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: books } = await supabase
    .from("books")
    .select(
      "id, title, slug, cover_image, status, view_count, created_at, chapters(id)",
    )
    .eq("author_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-6xl">
      <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Bảng điều khiển tác giả</h1>
          <p className="text-muted-foreground mt-1">
            Quản lý truyện đã xuất bản và bản nháp của bạn.
          </p>
        </div>
        <Link href="/dashboard/books/create">
          <Button className="gap-2">
            <Plus className="h-4 w-4" /> Tạo truyện mới
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Truyện của tôi</CardTitle>
        </CardHeader>
        <CardContent>
          {books && books.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {books.map((book) => (
                <div
                  key={book.id}
                  className="flex flex-col gap-4 rounded-lg border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex gap-4">
                    <div className="relative h-24 w-16 shrink-0 overflow-hidden rounded bg-muted">
                      {book.cover_image ? (
                        <Image
                          src={book.cover_image}
                          alt={book.title}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <BookOpen className="h-8 w-8 text-muted-foreground/50" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 overflow-hidden flex flex-col justify-between">
                      <div>
                        <h3
                          className="line-clamp-2 font-semibold text-lg leading-tight mb-1"
                          title={book.title}
                        >
                          {book.title}
                        </h3>
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${statusBadgeClass(book.status)}`}
                          >
                            {statusLabel(book.status)}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {book.chapters?.length || 0} chương
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {book.view_count} lượt xem
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-auto">
                    <Link href={`/dashboard/books/${book.id}/edit`}>
                      <Button
                        variant="outline"
                        className="w-full gap-2 text-xs h-9"
                      >
                        <Settings className="h-3 w-3" /> Chỉnh sửa truyện
                      </Button>
                    </Link>
                    <Link href={`/dashboard/books/${book.id}`}>
                      <Button
                        variant="secondary"
                        className="w-full gap-2 text-xs h-9"
                      >
                        <BookOpen className="h-3 w-3" /> Chương
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center border rounded-lg border-dashed bg-muted/30">
              <BookOpen className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-semibold">Không tìm thấy truyện</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-6">
                Bạn chưa tạo truyện nào. Hãy bắt đầu viết tác phẩm đầu tiên của
                bạn!
              </p>
              <Link href="/dashboard/books/create">
                <Button>Tạo truyện đầu tiên</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
