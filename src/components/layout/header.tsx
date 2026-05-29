import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signout } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { BookOpen, Search, User, LogOut, PenTool, Heart } from "lucide-react";

export async function Header() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="container mx-auto flex h-14 items-center justify-between gap-4 px-4 md:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-6">
          <Link href="/" className="flex shrink-0 items-center space-x-2">
            <BookOpen className="h-6 w-6 text-primary" />
            <span className="hidden font-bold sm:inline-block">EbookWeb</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <Link
              href="/books"
              className="text-muted-foreground transition-colors hover:text-primary"
            >
              Danh sách
            </Link>
            <Link
              href="/thao-luan"
              className="text-muted-foreground transition-colors hover:text-primary"
            >
              Thảo luận
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <form
            action="/books"
            method="get"
            className="relative hidden w-full max-w-md md:block"
          >
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              name="q"
              placeholder="Tìm truyện..."
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 pl-8 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
          </form>
          <nav className="flex items-center space-x-2">
            {user ? (
              <form action={signout} className="flex items-center space-x-2">
                <Link href="/profile">
                  <Button variant="ghost" size="icon" title="Hồ sơ">
                    <User className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/favorites">
                  <Button variant="ghost" size="icon" title="Yêu thích">
                    <Heart className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button variant="ghost" size="icon" title="Bảng điều khiển">
                    <PenTool className="h-4 w-4" />
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  type="submit"
                  title="Đăng xuất"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </form>
            ) : (
              <div className="flex space-x-2">
                <Link href="/login">
                  <Button variant="ghost">Đăng nhập</Button>
                </Link>
                <Link href="/register">
                  <Button>Đăng ký</Button>
                </Link>
              </div>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
