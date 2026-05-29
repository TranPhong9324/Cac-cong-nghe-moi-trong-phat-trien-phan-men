import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

const CATEGORIES = [
  { value: "thong-bao", label: "Thông báo" },
  { value: "tin-tuc", label: "Tin tức" },
  { value: "hoi-dap", label: "Hỏi đáp" },
  { value: "thao-luan", label: "Thảo luận" },
];

export default async function CreateDiscussionPage() {
  const supabase = await createClient();

  const { data: books } = await supabase
    .from("books")
    .select("id, title")
    .order("created_at", { ascending: false })
    .limit(200);

  async function createDiscussion(formData: FormData) {
    "use server";
    const title = formData.get("title")?.toString() || "";
    const content = formData.get("content")?.toString() || "";
    const category = formData.get("category")?.toString() || "thao-luan";
    const book_id = formData.get("book_id")?.toString() || null;

    if (!title || !content) return;

    const supabaseAction = await createClient();
    const {
      data: { user },
    } = await supabaseAction.auth.getUser();

    if (!user) {
      redirect("/login");
    }

    const { error, data } = await supabaseAction
      .from("discussions")
      .insert({
        title,
        content,
        category,
        book_id,
        author_id: user.id,
        is_pinned: false,
        comments_count: 0,
        views: 0,
      })
      .select()
      .single();

    if (error || !data) {
      // keep simple: redirect back with anchor
      redirect("/thao-luan");
    }

    redirect(`/thao-luan/${data.id}`);
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="rounded-md border bg-white p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Thảo luận / Thêm bài viết</h2>
        </div>

        <form action={createDiscussion} className="flex flex-col gap-6">
          <div>
            <label className="mb-2 block text-sm font-medium">Tiêu đề *</label>
            <input
              name="title"
              required
              className="w-full rounded-md border px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Nội dung *</label>
            <textarea
              name="content"
              required
              rows={10}
              className="w-full rounded-md border p-3"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Chuyên mục *
              </label>
              <select
                name="category"
                defaultValue="thong-bao"
                className="w-full rounded-md border px-3 py-2"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Gắn với truyện
              </label>
              <select
                name="book_id"
                defaultValue=""
                className="w-full rounded-md border px-3 py-2"
              >
                <option value="">--- Không có truyện được chọn ---</option>
                {books?.map((b: any) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded bg-primary px-4 py-2 text-white"
            >
              Thêm bài viết
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
