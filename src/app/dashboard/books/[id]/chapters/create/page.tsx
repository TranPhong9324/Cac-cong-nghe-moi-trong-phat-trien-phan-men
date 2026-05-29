import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { addChapter } from "@/app/actions/books";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

export default async function CreateChapterPage({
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
    .select("id, title, author_id")
    .eq("id", id)
    .single();

  if (!book || book.author_id !== user.id) {
    notFound();
  }

  const { data: chapters } = await supabase
    .from("chapters")
    .select("chapter_number")
    .eq("book_id", id)
    .order("chapter_number", { ascending: false })
    .limit(1);

  const nextChapterNum =
    chapters && chapters.length > 0
      ? Math.floor(chapters[0].chapter_number) + 1
      : 1;

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-4xl">
      <div className="mb-6">
        <Link href={`/dashboard/books/${book.id}`}>
          <Button variant="ghost" size="sm" className="gap-2 mb-4">
            <ArrowLeft className="h-4 w-4" /> Quay lại danh sách chương
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Thêm chương mới</h1>
        <p className="text-muted-foreground mt-1">
          Book: &quot;{book.title}&quot;
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Chi tiết chương</CardTitle>
          <CardDescription>
            Viết nội dung chương bên dưới. Hỗ trợ Markdown.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={async (formData: FormData) => {
              "use server";
              await addChapter(formData);
            }}
            className="flex flex-col gap-6"
          >
            <input type="hidden" name="bookId" value={book.id} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Số chương *</label>
                <Input
                  name="chapterNumber"
                  type="number"
                  step="0.1"
                  defaultValue={nextChapterNum}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Tiêu đề (Tùy chọn)
                </label>
                <Input name="title" placeholder="vd. Khởi đầu" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                Nội dung * (Hỗ trợ Markdown)
              </label>
              <textarea
                name="content"
                required
                placeholder="# Chapter Title&#10;&#10;Write your content here..."
                className="flex min-h-[400px] w-full rounded-md border border-input bg-transparent px-4 py-3 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono"
              />
            </div>

            <div className="flex gap-4 pt-4 border-t">
              <Link href={`/dashboard/books/${book.id}`} className="flex-1">
                <Button type="button" variant="outline" className="w-full">
                  Hủy
                </Button>
              </Link>
              <Button type="submit" className="flex-1">
                Xuất bản chương
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
