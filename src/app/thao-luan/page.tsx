import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const CATEGORIES = [
  { key: "all", label: "Tất cả" },
  { key: "thong-bao", label: "Thông báo" },
  { key: "tin-tuc", label: "Tin tức" },
  { key: "hoi-dap", label: "Hỏi đáp" },
  { key: "thao-luan", label: "Thảo luận" },
];

function formatRelative(dateStr?: string | null) {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    const diff = Date.now() - d.getTime();
    const sec = Math.floor(diff / 1000);
    if (sec < 60) return `${sec} giây`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min} phút`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr} giờ`;
    const day = Math.floor(hr / 24);
    return `${day} ngày`;
  } catch {
    return "-";
  }
}

export default async function DiscussionPage({
  searchParams,
}: {
  searchParams?: any;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const params = await searchParams;
  const category = (params?.category as string) || "all";

  let query = supabase
    .from("discussions")
    .select(
      "id, title, category, comments_count, views, last_posted_at, author_id, is_pinned",
    )
    .order("last_posted_at", { ascending: false });

  if (category && category !== "all") query = query.eq("category", category);

  const { data: discussions, error } = await query;

  // fetch small profile info for last posters (use author_id as poster) if available
  let profiles: Record<string, any> = {};
  if (discussions && discussions.length > 0) {
    const ids = Array.from(
      new Set(discussions.map((d: any) => d.author_id).filter(Boolean)),
    );
    if (ids.length > 0) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("id, display_name as full_name, avatar_url")
        .in("id", ids);
      if (profs) profs.forEach((p: any) => (profiles[p.id] = p));
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <span className="h-3 w-3 rounded-full bg-emerald-500 inline-block" />{" "}
          Thảo luận
        </h1>
      </div>

      <div className="mb-6 flex items-center justify-between">
        <nav className="flex items-center gap-3 overflow-auto">
          {CATEGORIES.map((c) => (
            <Link
              key={c.key}
              href={`/thao-luan?category=${encodeURIComponent(c.key)}`}
              className={`px-3 py-1 rounded-md text-sm ${category === c.key ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted/50"}`}
            >
              {c.label}
            </Link>
          ))}
        </nav>

        <div>
          <Link
            href={user ? "/thao-luan/create" : "/login"}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-white"
          >
            + Thêm
          </Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border bg-white">
        <table className="w-full min-w-[720px] table-fixed divide-y">
          <thead className="bg-muted/80 text-sm">
            <tr>
              <th className="p-3 text-left">Chủ đề</th>
              <th className="p-3 text-left">Chuyên mục</th>
              <th className="p-3 text-center">Bình luận</th>
              <th className="p-3 text-center">Lượt xem</th>
              <th className="p-3 text-center">Gần nhất</th>
              <th className="p-3 text-left">Người đăng cuối</th>
            </tr>
          </thead>
          <tbody>
            {error && (
              <tr>
                <td
                  colSpan={6}
                  className="p-6 text-center text-sm text-destructive"
                >
                  <div className="font-medium">
                    Lỗi khi tải dữ liệu thảo luận.
                  </div>
                  <div className="text-xs mt-1 whitespace-pre-wrap">
                    {error.message || JSON.stringify(error)}
                  </div>
                </td>
              </tr>
            )}

            {(!discussions || discussions.length === 0) && !error && (
              <tr>
                <td
                  colSpan={6}
                  className="p-6 text-center text-sm text-muted-foreground"
                >
                  Chưa có chủ đề nào.
                </td>
              </tr>
            )}

            {discussions &&
              discussions.map((d: any) => (
                <tr key={d.id} className="hover:bg-muted/30">
                  <td className="p-3 align-top">
                    <Link
                      href={`/thao-luan/${d.id}`}
                      className="font-medium text-foreground"
                    >
                      {d.is_pinned ? (
                        <span className="mr-2 text-yellow-500">★</span>
                      ) : null}
                      {d.title}
                    </Link>
                  </td>
                  <td className="p-3 align-top text-sm text-muted-foreground">
                    {d.category || "-"}
                  </td>
                  <td className="p-3 text-center align-top">
                    {d.comments_count ?? 0}
                  </td>
                  <td className="p-3 text-center align-top">{d.views ?? 0}</td>
                  <td className="p-3 text-center align-top">
                    {formatRelative(d.last_posted_at)}
                  </td>
                  <td className="p-3 align-top">
                    <div className="flex items-center gap-2">
                      {profiles[d.author_id]?.avatar_url ? (
                        <img
                          src={profiles[d.author_id].avatar_url}
                          alt="avatar"
                          className="h-7 w-7 rounded-full object-cover"
                        />
                      ) : (
                        <div className="h-7 w-7 rounded-full bg-muted" />
                      )}
                      <div className="text-sm">
                        {profiles[d.author_id]?.full_name ?? "-"}
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
