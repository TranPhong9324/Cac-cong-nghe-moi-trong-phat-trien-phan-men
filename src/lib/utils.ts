import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function statusLabel(status: string | null | undefined) {
  switch (status) {
    case "completed":
      return "Hoàn thành";
    case "paused":
      return "Tạm ngưng";
    case "ongoing":
      return "Đang tiến hành";
    default:
      return status || "";
  }
}

export function statusBadgeClass(status: string | null | undefined) {
  switch (status) {
    case "completed":
      return "bg-green-50 text-green-700 dark:text-green-400";
    case "paused":
      return "bg-slate-100 text-slate-800";
    case "ongoing":
    default:
      return "bg-blue-50 text-blue-700 dark:text-blue-400";
  }
}

export function statusBadgeOverlayClass(status: string | null | undefined) {
  switch (status) {
    case "completed":
      return "inline-flex rounded-full bg-green-700/60 px-2 py-1 text-xs text-white";
    case "paused":
      return "inline-flex rounded-full bg-slate-700/60 px-2 py-1 text-xs text-white";
    case "ongoing":
    default:
      return "inline-flex rounded-full bg-blue-700/60 px-2 py-1 text-xs text-white";
  }
}
