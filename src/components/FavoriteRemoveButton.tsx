"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

type Props = { bookId: string };

export default function FavoriteRemoveButton({ bookId }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    if (!confirm("Bạn có chắc muốn bỏ yêu thích truyện này?")) return;
    setLoading(true);
    try {
      const res = await fetch("/api/favorites/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert("Không thể bỏ yêu thích: " + (json?.error || res.statusText));
      } else {
        router.refresh();
      }
    } catch (err: any) {
      alert("Lỗi khi gọi server: " + (err?.message || String(err)));
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="opacity-0 group-hover:opacity-100 rounded p-2 text-muted-foreground hover:text-destructive transition-opacity duration-150"
      title="Bỏ yêu thích"
    >
      <Trash2 className="h-5 w-5" />
    </button>
  );
}
