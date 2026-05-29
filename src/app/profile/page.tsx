import { redirect } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export default async function ProfilePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const { count: readCount } = await supabase
    .from("recent_reads")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  const { count: postedCount } = await supabase
    .from("books")
    .select("*", { count: "exact", head: true })
    .eq("author_id", user.id);

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-4xl">
      <h1 className="mb-8 text-3xl font-bold">Hồ sơ của tôi</h1>

      <div className="grid gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Chi tiết hồ sơ</CardTitle>
            <CardDescription>
              Thông tin tổng quan về tài khoản của bạn.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full bg-muted mt-1">
              {profile?.avatar_url ? (
                <Image
                  src={profile.avatar_url}
                  alt={profile.display_name}
                  width={96}
                  height={96}
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-muted-foreground uppercase">
                  {profile?.display_name?.charAt(0) || user.email?.charAt(0)}
                </div>
              )}
            </div>
            <div className="flex-1 space-y-1">
              <h2 className="text-2xl font-semibold">
                {profile?.display_name || user.email}
              </h2>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              
              <div className="mt-6 space-y-3 text-sm pt-4 border-t">
                <div className="flex items-center justify-between max-w-xs">
                  <span className="text-muted-foreground">Ngày tạo tài khoản:</span>
                  <span className="font-medium">
                    {new Date(user.created_at).toLocaleDateString("vi-VN")}
                  </span>
                </div>
                <div className="flex items-center justify-between max-w-xs">
                  <span className="text-muted-foreground">Số truyện đã đọc:</span>
                  <span className="font-medium">{readCount || 0}</span>
                </div>
                <div className="flex items-center justify-between max-w-xs">
                  <span className="text-muted-foreground">Số truyện đã đăng:</span>
                  <span className="font-medium">{postedCount || 0}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
