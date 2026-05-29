import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createBook } from "@/app/actions/books";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

export default async function CreateBookPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Ensure canonical genre list exists (adds any missing genres)
  const CANONICAL_GENRES = [
    // NHÓM 1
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
    // NHÓM 2
    "Shounen (Thiếu niên)",
    "Seinen (Thanh niên)",
    "Shoujo (Thiếu nữ)",
    "Josei (Phụ nữ trưởng thành)",
    "Female Protagonist (Nữ chính)",
    // NHÓM 3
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
    // NHÓM 4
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
    // NHÓM 5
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

  // Insert any missing canonical genres into DB so they appear in the UI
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

  return (
    <div className="container mx-auto max-w-5xl p-4 md:p-8">
      <div className="mb-6">
        <Link href="/dashboard">
          <Button variant="ghost" size="sm" className="gap-2 mb-4">
            <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Tạo truyện mới</h1>
        <p className="text-muted-foreground mt-1">
          Điền thông tin theo mẫu đăng truyện.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form action={createBook} className="flex flex-col gap-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">Tiêu đề *</label>
                <Input
                  name="title"
                  required
                  placeholder="Nhập tiêu đề truyện"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">Tên khác</label>
                <Input
                  name="altTitles"
                  placeholder="Ngăn cách nhiều tên bằng dấu chấm phẩy ;"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Tác giả</label>
                <Input name="originalAuthor" placeholder="Tên tác giả gốc" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Họa sĩ</label>
                <Input name="illustrator" placeholder="Có thể bỏ trống" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Loại truyện</label>
                <select
                  name="bookType"
                  defaultValue="translated"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="translated">Truyện dịch</option>
                  <option value="original">Truyện sáng tác</option>
                </select>
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">Thể loại *</label>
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
                  required
                  placeholder="Tóm tắt bối cảnh và nội dung chính của truyện"
                  className="flex min-h-32 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">Chú thích thêm</label>
                <textarea
                  name="notes"
                  placeholder="Thông tin thêm về truyện, nhóm dịch, link nguồn..."
                  className="flex min-h-28 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Tình trạng *</label>
                <select
                  name="status"
                  defaultValue="ongoing"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="ongoing">Đang tiến hành</option>
                  <option value="completed">Hoàn thành</option>
                  <option value="paused">Tạm ngưng</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Ảnh bìa</label>
                <Input type="file" name="cover" accept="image/*" />
              </div>
            </div>

            <div className="flex gap-4 pt-4 border-t">
              <Link href="/dashboard" className="flex-1">
                <Button type="button" variant="outline" className="w-full">
                  Quay lại
                </Button>
              </Link>
              <Button type="submit" className="flex-1">
                Thêm truyện
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
