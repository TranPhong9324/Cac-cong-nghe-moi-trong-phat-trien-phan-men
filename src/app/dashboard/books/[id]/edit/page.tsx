import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import {
  editBook,
  deleteBook,
  editChapter,
  deleteChapter,
} from "@/app/actions/books";
import { Button } from "@/components/ui/button";
import ConfirmSubmit from "@/components/ui/ConfirmSubmit";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Trash2, Plus } from "lucide-react";
import { BookEditorTree } from "@/components/dashboard/BookEditorTree";

export default async function EditBookPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams?:
    | { panel?: string; chapterId?: string }
    | Promise<{ panel?: string; chapterId?: string }>;
}) {
  const { id } = await params;
  const sp = (await searchParams) as
    | { panel?: string; chapterId?: string }
    | undefined;
  const panel = sp?.panel === "chapter" ? "chapter" : "book";
  const selectedChapterId = sp?.chapterId || null;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: book } = await supabase
    .from("books")
    .select("*, book_genres(genre_id)")
    .eq("id", id)
    .single();

  if (!book || book.author_id !== user.id) {
    notFound();
  }

  // Ensure canonical genre list exists so editors can pick from standardized genres
  const CANONICAL_GENRES = [
    "Chinese Novel (Truyện Trung Quốc)",
    "Korean Novel (Truyện Hàn Quốc)",
    "English Novel (Truyện Âu Mỹ)",
    "Web Novel (Truyện mạng)",
    "Fanfiction (Đồng nhân)",
    "One shot (Truyện ngắn 1 chương)",
    "Adapted to Anime",
    "Adapted to Drama CD",
    "Adapted to Manga",
    "Adapted to Manhua",
    "Adapted to Manhwa",
    "Shounen (Thiếu niên)",
    "Seinen (Thanh niên)",
    "Shoujo (Thiếu nữ)",
    "Josei (Phụ nữ trưởng thành)",
    "Female Protagonist (Nữ chính)",
    "Fantasy (Kỳ ảo)",
    "Magic (Phép thuật)",
    "Supernatural (Siêu nhiên)",
    "Super Power (Siêu năng lực)",
    "Isekai (Xuyên không)",
    "Game",
    "Otome Game (Trò chơi hẹn hò cho nữ)",
    "Historical (Lịch sử)",
    "Wuxia (Võ hiệp)",
    "Xianxia (Tiên hiệp)",
    "Military (Quân sự)",
    "Wars (Chiến tranh)",
    "School Life (Học đường)",
    "Workplace (Công sở)",
    "Slice of Life (Đời thường)",
    "Slow Life (Cuộc sống chậm rãi)",
    "Science Fiction (Khoa học viễn tưởng)",
    "Mecha (Robot/Giáp máy)",
    "Action (Hành động)",
    "Adventure (Phiêu lưu)",
    "Martial Arts (Võ thuật)",
    "Comedy (Hài hước)",
    "Parody (Giễu nhại)",
    "Satire (Châm biếm)",
    "Misunderstanding (Hiểu lầm)",
    "Drama (Kịch tính)",
    "Psychological (Tâm lý)",
    "Suspense (Hồi hộp)",
    "Horror (Kinh dị)",
    "Mystery (Trinh thám/Bí ẩn)",
    "Tragedy (Bi kịch)",
    "Character Growth (Phát triển nhân vật)",
    "Cooking (Ẩm thực)",
    "Sports (Thể thao)",
    "Romance (Lãng mạn)",
    "Age Gap (Chênh lệch tuổi tác)",
    "Different Social Status (Khác biệt địa vị xã hội)",
    "Harem (Một nam nhiều nữ)",
    "Reverse Harem (Một nữ nhiều nam)",
    "Boys Love",
    "Shounen ai (Tình cảm nhẹ nhàng)",
    "Yuri",
    "Shoujo ai (Tình cảm nhẹ nhàng)",
    "Yandere (Yêu cuồng loạn, chiếm hữu)",
  ];

  const { data: existingGenres } = await supabase.from("genres").select("name");
  const existingNames = new Set((existingGenres || []).map((g: any) => g.name));
  const toInsert = CANONICAL_GENRES.filter((n) => !existingNames.has(n)).map(
    (name) => ({ name }),
  );
  if (toInsert.length > 0) {
    await supabase.from("genres").insert(toInsert);
  }

  const { data: genres } = await supabase
    .from("genres")
    .select("*")
    .order("name");
  const currentGenreIds = (book.book_genres || []).map(
    (genre: { genre_id: string }) => genre.genre_id,
  );
  const currentStatus =
    book.status === "completed"
      ? "completed"
      : book.status === "ongoing"
        ? "ongoing"
        : "paused";

  const { data: chapters } = await supabase
    .from("chapters")
    .select("id, title, chapter_number")
    .eq("book_id", book.id)
    .order("chapter_number", { ascending: true });

  const { data: selectedChapter } =
    panel === "chapter" && selectedChapterId
      ? await supabase
          .from("chapters")
          .select("id, title, chapter_number, content")
          .eq("id", selectedChapterId)
          .eq("book_id", book.id)
          .single()
      : { data: null };

  return (
    <div className="container mx-auto max-w-7xl p-4 md:p-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="gap-2 px-0">
              <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">Chỉnh sửa truyện</h1>
          <p className="mt-1 text-muted-foreground">
            Cập nhật thông tin cho &quot;{book.title}&quot;
          </p>
        </div>
        <div className="flex items-center gap-2">
          <form id={`delete-book-${book.id}`} action={deleteBook}>
            <input type="hidden" name="bookId" value={book.id} />
          </form>
          <ConfirmSubmit formId={`delete-book-${book.id}`}>
            <Trash2 className="h-4 w-4" />
          </ConfirmSubmit>
        </div>
      </div>

      {chapters?.map((chapter) => (
        <form
          key={chapter.id}
          id={`delete-chapter-${chapter.id}`}
          action={deleteChapter}
        >
          <input type="hidden" name="chapterId" value={chapter.id} />
          <input type="hidden" name="bookId" value={book.id} />
        </form>
      ))}

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <BookEditorTree
          bookId={book.id}
          bookTitle={book.title}
          chapters={chapters || []}
          activePanel={panel}
          activeChapterId={selectedChapter?.id || null}
        />

        <Card className="border-slate-200 bg-white shadow-sm">
          <CardContent className="p-6">
            {panel === "chapter" && selectedChapter ? (
              <form action={editChapter} className="flex flex-col gap-6">
                <input type="hidden" name="bookId" value={book.id} />
                <input
                  type="hidden"
                  name="chapterId"
                  value={selectedChapter.id}
                />

                <div className="mb-2 flex items-center justify-between border-b pb-3">
                  <div>
                    <h2 className="text-xl font-semibold">Chương</h2>
                    <p className="text-sm text-muted-foreground">
                      Chỉnh sửa chương hiện tại
                    </p>
                  </div>
                  <Link
                    href="?panel=book"
                    className="text-sm font-medium text-blue-700 hover:text-blue-900"
                  >
                    Book
                  </Link>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Tiêu đề *</label>
                    <Input
                      name="title"
                      required
                      defaultValue={selectedChapter.title || ""}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Số chương *</label>
                    <Input
                      name="chapterNumber"
                      type="number"
                      step="0.1"
                      required
                      defaultValue={selectedChapter.chapter_number}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Nội dung * (Hỗ trợ Markdown)
                  </label>
                  <textarea
                    name="content"
                    required
                    defaultValue={selectedChapter.content || ""}
                    className="flex min-h-[420px] w-full rounded-md border border-input bg-transparent px-4 py-3 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono"
                  />
                </div>

                <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row">
                  <Button type="submit" className="flex-1">
                    Lưu chương
                  </Button>
                  <Link
                    href={`/dashboard/books/${book.id}/chapters/create`}
                    className="flex-1"
                  >
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full gap-2"
                    >
                      <Plus className="h-4 w-4" /> Thêm chương
                    </Button>
                  </Link>
                  <ConfirmSubmit
                    formId={`delete-chapter-${selectedChapter.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </ConfirmSubmit>
                </div>
              </form>
            ) : (
              <form action={editBook} className="flex flex-col gap-6">
                <input type="hidden" name="bookId" value={book.id} />
                <input
                  type="hidden"
                  name="existingCover"
                  value={book.cover_image || ""}
                />

                <div className="mb-2 flex items-center justify-between border-b pb-3">
                  <div>
                    <h2 className="text-xl font-semibold">Book</h2>
                    <p className="text-sm text-muted-foreground">
                      Chỉnh sửa thông tin truyện
                    </p>
                  </div>
                  <Link href={`/dashboard/books/${book.id}/chapters/create`}>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                    >
                      <Plus className="h-4 w-4" /> Thêm chương
                    </Button>
                  </Link>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">Tiêu đề *</label>
                    <Input name="title" required defaultValue={book.title} />
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">Tên khác</label>
                    <Input
                      name="altTitles"
                      defaultValue={book.alt_titles || ""}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Tác giả</label>
                    <Input
                      name="originalAuthor"
                      defaultValue={book.original_author || ""}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Họa sĩ</label>
                    <Input
                      name="illustrator"
                      defaultValue={book.illustrator || ""}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Loại truyện</label>
                    <select
                      name="bookType"
                      defaultValue={book.book_type || "translated"}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      <option value="translated">Truyện dịch</option>
                      <option value="original">Truyện sáng tác</option>
                    </select>
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">Thể loại</label>
                    <div className="grid grid-cols-2 gap-2 rounded-md border p-3 md:grid-cols-4">
                      {genres?.map((g) => (
                        <label
                          key={g.id}
                          className="flex items-center gap-2 text-sm"
                        >
                          <input
                            type="checkbox"
                            name="genreIds"
                            value={g.id}
                            defaultChecked={currentGenreIds.includes(g.id)}
                            className="h-4 w-4"
                          />
                          <span>{g.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">Tóm tắt *</label>
                    <textarea
                      name="description"
                      defaultValue={book.description || ""}
                      className="flex min-h-40 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">
                      Chú thích thêm
                    </label>
                    <textarea
                      name="notes"
                      defaultValue={book.notes || ""}
                      className="flex min-h-28 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Tình trạng</label>
                    <select
                      name="status"
                      defaultValue={currentStatus}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      <option value="ongoing">Đang tiến hành</option>
                      <option value="completed">Hoàn thành</option>
                      <option value="paused">Tạm ngưng</option>
                    </select>
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">Ảnh bìa</label>
                    {book.cover_image && (
                      <div className="mb-2 relative h-40 w-28 overflow-hidden rounded border bg-muted">
                        <Image
                          src={book.cover_image}
                          alt="Current Cover"
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <Input type="file" name="cover" accept="image/*" />
                  </div>
                </div>

                <div className="flex gap-4 pt-4 border-t">
                  <Link href="/dashboard" className="flex-1">
                    <Button type="button" variant="outline" className="w-full">
                      Hủy
                    </Button>
                  </Link>
                  <Button type="submit" className="flex-1">
                    Lưu thay đổi
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
