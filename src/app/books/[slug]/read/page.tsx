import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function ReadBookPage({
  params,
}: {
  params: { slug: string };
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: book } = await supabase
    .from("books")
    .select("id, author_id, status")
    .eq("slug", slug)
    .single();

  if (!book) {
    notFound();
  }

  // 'draft' and 'published' statuses removed; no special blocking here.

  const { data: firstChapter } = await supabase
    .from("chapters")
    .select("chapter_number")
    .eq("book_id", book.id)
    .order("chapter_number", { ascending: true })
    .limit(1)
    .single();

  if (!firstChapter) {
    redirect(`/books/${slug}`);
  }

  redirect(`/books/${slug}/${firstChapter.chapter_number}`);
}
