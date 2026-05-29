"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addGenre(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  // Check admin role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return { error: "Requires admin role" };
  }

  const name = formData.get("name") as string;
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

  const { error } = await supabase.from("genres").insert({ name, slug });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/genres");
  revalidatePath("/", "layout"); // to update sidebar
  return { success: true };
}

export async function addMultipleGenres(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  // Check admin role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return { error: "Requires admin role" };
  }

  const names = formData
    .getAll("names")
    .filter((v) => typeof v === "string") as string[];
  if (names.length === 0) return { error: "No genres selected" };

  const toInsert = names.map((name) => ({
    name,
    slug: name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, ""),
  }));

  const { error } = await supabase.from("genres").insert(toInsert);
  if (error) return { error: error.message };

  revalidatePath("/admin/genres");
  revalidatePath("/", "layout");
  return { success: true };
}
