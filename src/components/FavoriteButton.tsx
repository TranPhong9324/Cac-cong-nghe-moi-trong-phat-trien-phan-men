"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

export default function FavoriteButton({
  bookId,
  bookTitle,
  initialIsFavorite,
  hasUser,
}: {
  bookId: string;
  bookTitle: string;
  initialIsFavorite: boolean;
  hasUser: boolean;
}) {
  const [isFavorite, setIsFavorite] = useState(initialIsFavorite);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const toggleFavorite = async () => {
    if (!hasUser) {
      alert("Vui lòng đăng nhập để thêm vào danh sách yêu thích.");
      router.push("/login");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/favorites/toggle", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ bookId }),
      });

      if (!res.ok) {
        throw new Error("Lỗi khi cập nhật yêu thích");
      }

      setIsFavorite(!isFavorite);
      router.refresh();
    } catch (error) {
      alert("Đã có lỗi xảy ra. Vui lòng thử lại sau.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant={isFavorite ? "destructive" : "outline"}
      size="lg"
      className="h-12 px-8 w-full sm:w-auto flex items-center gap-2"
      onClick={toggleFavorite}
      disabled={loading}
    >
      <Heart className={`h-5 w-5 ${isFavorite ? "fill-current" : ""}`} />
      {isFavorite ? "Đã yêu thích" : "Yêu thích"}
    </Button>
  );
}
