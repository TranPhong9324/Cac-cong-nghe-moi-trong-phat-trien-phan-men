import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addGenre, addMultipleGenres } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export default async function AdminGenresPage() {
  const supabase = await createClient();

  // Verify Admin
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return (
      <div className="container mx-auto p-8 text-center text-red-500">
        You do not have permission to view this page.
      </div>
    );
  }

  // Fetch Genres
  const { data: genres } = await supabase
    .from("genres")
    .select("*")
    .order("name");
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

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-4xl">
      <h1 className="mb-8 text-3xl font-bold">Manage Genres</h1>

      <div className="grid gap-8 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Add New Genre</CardTitle>
            <CardDescription>Create a new book genre.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              action={async (formData: FormData) => {
                "use server";
                await addGenre(formData);
              }}
              className="flex gap-2"
            >
              <Input
                name="name"
                placeholder="Genre Name (e.g. Fantasy)"
                required
              />
              <Button type="submit">Add</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Existing Genres</CardTitle>
          </CardHeader>
          <CardContent>
            {genres && genres.length > 0 ? (
              <ul className="grid gap-2">
                {genres.map((g) => (
                  <li
                    key={g.id}
                    className="flex justify-between items-center rounded-md border p-2 text-sm"
                  >
                    <span>{g.name}</span>
                    <span className="text-muted-foreground">{g.slug}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No genres found.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle>Bulk Import Canonical Genres</CardTitle>
            <CardDescription>
              Select from a curated list and add missing genres to the database.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              action={async (formData: FormData) => {
                "use server";
                await addMultipleGenres(formData);
              }}
              className="grid gap-2"
            >
              <div className="grid max-h-64 overflow-auto grid-cols-2 gap-2 md:grid-cols-3">
                {CANONICAL_GENRES.map((name) => (
                  <label key={name} className="flex items-center gap-2 p-2">
                    <input
                      type="checkbox"
                      name="names"
                      value={name}
                      className="h-4 w-4"
                    />
                    <span className="text-sm">{name}</span>
                  </label>
                ))}
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="submit">Add Selected</Button>
                <Button type="reset" variant="outline">
                  Clear
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
