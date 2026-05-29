import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { deleteChapter, reorderChapter } from "@/app/actions/books";
import { Button } from "@/components/ui/button";
import ConfirmSubmit from "@/components/ui/ConfirmSubmit";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  ArrowLeft,
  Plus,
  Settings,
  Trash2,
  ChevronUp,
  ChevronDown,
} from "lucide-react";

export default async function ManageBookPage({
  params,
}: {
  params: { id: string };
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: book } = await supabase
    .from("books")
    .select("*")
    .eq("id", id)
    .single();

  if (!book || book.author_id !== user.id) {
    notFound();
  }

  const { data: chapters } = await supabase
    .from("chapters")
    .select("id, title, chapter_number, created_at")
    .eq("book_id", id)
    .order("chapter_number", { ascending: true });

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-4xl">
      <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="gap-2 mb-4">
              <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">Quản lý chương</h1>
          <p className="text-muted-foreground mt-1">
            Book: &quot;{book.title}&quot;
          </p>
        </div>
        <Link href={`/dashboard/books/${book.id}/chapters/create`}>
          <Button className="gap-2">
            <Plus className="h-4 w-4" /> Thêm chương
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách chương</CardTitle>
          <CardDescription>
            Dùng các nút di chuyển để sắp xếp lại chương theo số chương.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chapters && chapters.length > 0 ? (
            <div className="grid gap-3">
              {chapters.map((ch, index) => (
                <div
                  key={ch.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between rounded-lg border bg-card p-4 shadow-sm gap-4"
                >
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">
                      Chương {ch.chapter_number}{" "}
                      {ch.title && (
                        <span className="text-muted-foreground font-normal ml-2">
                          - {ch.title}
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Xuất bản vào{" "}
                      {new Date(ch.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <form action={reorderChapter}>
                      <input type="hidden" name="chapterId" value={ch.id} />
                      <input type="hidden" name="bookId" value={book.id} />
                      <Button
                        variant="outline"
                        size="icon"
                        title="Di chuyển chương lên"
                        name="direction"
                        value="up"
                        type="submit"
                        disabled={index === 0}
                      >
                        <ChevronUp className="h-4 w-4" />
                      </Button>
                    </form>
                    <form action={reorderChapter}>
                      <input type="hidden" name="chapterId" value={ch.id} />
                      <input type="hidden" name="bookId" value={book.id} />
                      <Button
                        variant="outline"
                        size="icon"
                        title="Di chuyển chương xuống"
                        name="direction"
                        value="down"
                        type="submit"
                        disabled={index === (chapters?.length || 0) - 1}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </form>
                    <Link
                      href={`/dashboard/books/${book.id}/chapters/${ch.id}/edit`}
                    >
                      <Button variant="outline" size="sm" className="gap-2">
                        <Settings className="h-4 w-4" /> Chỉnh sửa
                      </Button>
                    </Link>
                    <form id={`delete-chapter-${ch.id}`} action={deleteChapter}>
                      <input type="hidden" name="chapterId" value={ch.id} />
                      <input type="hidden" name="bookId" value={book.id} />
                    </form>
                    <ConfirmSubmit
                      formId={`delete-chapter-${ch.id}`}
                      className=""
                    >
                      <Trash2 className="h-4 w-4" />
                    </ConfirmSubmit>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center border rounded-lg border-dashed bg-muted/30">
              <h3 className="text-lg font-semibold">Chưa có chương nào</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-6">
                Bắt đầu thêm chương cho truyện của bạn để độc giả có thể thưởng
                thức.
              </p>
              <Link href={`/dashboard/books/${book.id}/chapters/create`}>
                <Button>Thêm chương đầu tiên</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
