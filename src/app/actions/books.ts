"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

function slugifyTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

// Note: DB enforces status values ('ongoing','completed','paused')

function getOptionalText(formData: FormData, key: string) {
  const value = formData.get(key);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function getBooleanFlag(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

export async function createBook(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Must be logged in to create a book");

  const title = formData.get("title") as string;
  const slug = slugifyTitle(title);
  const description = formData.get("description") as string;
  let status = (formData.get("status") as string) || "ongoing";
  const genreIds = formData
    .getAll("genreIds")
    .filter(
      (value): value is string => typeof value === "string" && value.length > 0,
    );
  const fallbackCategoryId = formData.get("category");
  if (
    genreIds.length === 0 &&
    typeof fallbackCategoryId === "string" &&
    fallbackCategoryId
  ) {
    genreIds.push(fallbackCategoryId);
  }
  const altTitles = getOptionalText(formData, "altTitles");
  const sensitiveContent = getBooleanFlag(formData, "sensitiveContent");
  const originalAuthor = getOptionalText(formData, "originalAuthor");
  const illustrator = getOptionalText(formData, "illustrator");
  const discussionTopic = getOptionalText(formData, "discussionTopic");
  const bookType = getOptionalText(formData, "bookType") || "translated";
  const translationGroup = getOptionalText(formData, "translationGroup");
  const notes = getOptionalText(formData, "notes");

  // Handle cover image upload if present
  const coverFile = formData.get("cover") as File;
  let cover_image = null;

  if (coverFile && coverFile.size > 0) {
    const fileExt = coverFile.name.split(".").pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const { error: uploadError, data } = await supabase.storage
      .from("covers")
      .upload(`${user.id}/${fileName}`, coverFile);

    if (!uploadError && data) {
      const {
        data: { publicUrl },
      } = supabase.storage.from("covers").getPublicUrl(data.path);
      cover_image = publicUrl;
    }
  }

  let { data: book, error } = await supabase
    .from("books")
    .insert({
      title,
      slug,
      description,
      status,
      author_id: user.id,
      cover_image,
      alt_titles: altTitles,
      sensitive_content: sensitiveContent,
      original_author: originalAuthor,
      illustrator,
      discussion_topic: discussionTopic,
      book_type: bookType,
      translation_group: translationGroup,
      notes,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (book && genreIds.length > 0) {
    await supabase
      .from("book_genres")
      .insert(
        genreIds.map((genreId) => ({ book_id: book.id, genre_id: genreId })),
      );
  }

  revalidatePath("/dashboard");
  revalidatePath("/");
  redirect(`/dashboard/books/${book.id}`);
}

export async function editBook(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const bookId = formData.get("bookId") as string;
  const title = formData.get("title") as string;
  const slug = slugifyTitle(title);
  const description = formData.get("description") as string;
  let status = (formData.get("status") as string) || "ongoing";
  const genreIds = formData
    .getAll("genreIds")
    .filter(
      (value): value is string => typeof value === "string" && value.length > 0,
    );
  const fallbackCategoryId = formData.get("category");
  if (
    genreIds.length === 0 &&
    typeof fallbackCategoryId === "string" &&
    fallbackCategoryId
  ) {
    genreIds.push(fallbackCategoryId);
  }
  const altTitles = getOptionalText(formData, "altTitles");
  const sensitiveContent = getBooleanFlag(formData, "sensitiveContent");
  const originalAuthor = getOptionalText(formData, "originalAuthor");
  const illustrator = getOptionalText(formData, "illustrator");
  const discussionTopic = getOptionalText(formData, "discussionTopic");
  const bookType = getOptionalText(formData, "bookType") || "translated";
  const translationGroup = getOptionalText(formData, "translationGroup");
  const notes = getOptionalText(formData, "notes");

  // Handle cover image upload if present
  const coverFile = formData.get("cover") as File;
  let cover_image = formData.get("existingCover") as string;

  if (coverFile && coverFile.size > 0) {
    const fileExt = coverFile.name.split(".").pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const { error: uploadError, data } = await supabase.storage
      .from("covers")
      .upload(`${user.id}/${fileName}`, coverFile);

    if (!uploadError && data) {
      const {
        data: { publicUrl },
      } = supabase.storage.from("covers").getPublicUrl(data.path);
      cover_image = publicUrl;
    }
  }

  let { error } = await supabase
    .from("books")
    .update({
      title,
      slug,
      description,
      status,
      cover_image,
      alt_titles: altTitles,
      sensitive_content: sensitiveContent,
      original_author: originalAuthor,
      illustrator,
      discussion_topic: discussionTopic,
      book_type: bookType,
      translation_group: translationGroup,
      notes,
    })
    .eq("id", bookId)
    .eq("author_id", user.id); // Ensure security

  if (error) throw new Error(error.message);

  // Update category
  await supabase.from("book_genres").delete().eq("book_id", bookId);
  if (genreIds.length > 0) {
    await supabase
      .from("book_genres")
      .insert(
        genreIds.map((genreId) => ({ book_id: bookId, genre_id: genreId })),
      );
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/books/${bookId}`);
  redirect(`/dashboard/books/${bookId}`);
}

export async function deleteBook(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const bookId = formData.get("bookId") as string;

  const { error } = await supabase
    .from("books")
    .delete()
    .eq("id", bookId)
    .eq("author_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function addChapter(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const bookId = formData.get("bookId") as string;
  const title = formData.get("title") as string;
  const content = formData.get("content") as string;
  const chapterNumber = parseFloat(formData.get("chapterNumber") as string);

  // Verify book ownership
  const { data: book } = await supabase
    .from("books")
    .select("id")
    .eq("id", bookId)
    .eq("author_id", user.id)
    .single();
  if (!book) throw new Error("Book not found or unauthorized");

  const { error } = await supabase
    .from("chapters")
    .insert({ book_id: bookId, chapter_number: chapterNumber, title, content });

  if (error) throw new Error(error.message);

  revalidatePath(`/dashboard/books/${bookId}`);
  redirect(`/dashboard/books/${bookId}`);
}

export async function editChapter(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const chapterId = formData.get("chapterId") as string;
  const bookId = formData.get("bookId") as string;
  const title = formData.get("title") as string;
  const content = formData.get("content") as string;
  const chapterNumber = parseFloat(formData.get("chapterNumber") as string);

  // Verify book ownership
  const { data: book } = await supabase
    .from("books")
    .select("id")
    .eq("id", bookId)
    .eq("author_id", user.id)
    .single();
  if (!book) throw new Error("Book not found or unauthorized");

  const { error } = await supabase
    .from("chapters")
    .update({ chapter_number: chapterNumber, title, content })
    .eq("id", chapterId);

  if (error) throw new Error(error.message);

  revalidatePath(`/dashboard/books/${bookId}`);
  redirect(`/dashboard/books/${bookId}`);
}

export async function deleteChapter(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const chapterId = formData.get("chapterId") as string;
  const bookId = formData.get("bookId") as string;

  // Verify book ownership
  const { data: book } = await supabase
    .from("books")
    .select("id")
    .eq("id", bookId)
    .eq("author_id", user.id)
    .single();
  if (!book) throw new Error("Book not found or unauthorized");

  const { error } = await supabase
    .from("chapters")
    .delete()
    .eq("id", chapterId);
  if (!user) throw new Error("Unauthorized");
  if (error) throw new Error(error.message);

  revalidatePath(`/dashboard/books/${bookId}`);
  redirect(`/dashboard/books/${bookId}`);
}

export async function reorderChapter(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const bookId = formData.get("bookId") as string;
  const chapterId = formData.get("chapterId") as string;
  const direction = formData.get("direction") as "up" | "down";

  const { data: book } = await supabase
    .from("books")
    .select("id")
    .eq("id", bookId)
    .eq("author_id", user.id)
    .single();

  if (!book) throw new Error("Book not found or unauthorized");

  const { data: chapters, error } = await supabase
    .from("chapters")
    .select("id, chapter_number")
    .eq("book_id", bookId)
    .order("chapter_number", { ascending: true });

  if (error) throw new Error(error.message);

  const currentIndex =
    chapters?.findIndex((chapter) => chapter.id === chapterId) ?? -1;
  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;

  if (
    currentIndex < 0 ||
    targetIndex < 0 ||
    targetIndex >= (chapters?.length ?? 0)
  ) {
    throw new Error("Cannot reorder chapter in that direction");
  }

  const currentChapter = chapters[currentIndex];
  const targetChapter = chapters[targetIndex];
  const temporaryNumber = Number(currentChapter.chapter_number) + 1000000;

  const { error: firstUpdateError } = await supabase
    .from("chapters")
    .update({ chapter_number: temporaryNumber })
    .eq("id", currentChapter.id);

  if (firstUpdateError) throw new Error(firstUpdateError.message);

  const { error: secondUpdateError } = await supabase
    .from("chapters")
    .update({ chapter_number: currentChapter.chapter_number })
    .eq("id", targetChapter.id);

  if (secondUpdateError) throw new Error(secondUpdateError.message);

  const { error: thirdUpdateError } = await supabase
    .from("chapters")
    .update({ chapter_number: targetChapter.chapter_number })
    .eq("id", currentChapter.id);

  if (thirdUpdateError) throw new Error(thirdUpdateError.message);

  revalidatePath(`/dashboard/books/${bookId}`);
  redirect(`/dashboard/books/${bookId}`);
}

export async function toggleFavorite(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user)
    return { error: "Bạn phải đăng nhập để đánh dấu yêu thích truyện" };

  const bookId = formData.get("bookId") as string;
  const pathname = formData.get("pathname") as string;

  const { data: existing } = await supabase
    .from("favorites")
    .select("user_id")
    .eq("user_id", user.id)
    .eq("book_id", bookId)
    .single();

  if (existing) {
    await supabase
      .from("favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("book_id", bookId);
  } else {
    await supabase
      .from("favorites")
      .insert({ user_id: user.id, book_id: bookId });
  }

  revalidatePath(pathname);
  return { success: true };
}
