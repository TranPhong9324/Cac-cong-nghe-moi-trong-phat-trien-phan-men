"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  EllipsisVertical,
  Plus,
  PencilLine,
  Trash2,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type EditorTreeChapter = {
  id: string;
  title: string | null;
  chapter_number: number;
};

type ContextTarget =
  | { type: "book" }
  | { type: "chapter"; chapterId: string; chapterTitle: string | null }
  | null;

export function BookEditorTree({
  bookId,
  bookTitle,
  chapters,
  activePanel,
  activeChapterId,
}: {
  bookId: string;
  bookTitle: string;
  chapters: EditorTreeChapter[];
  activePanel: "book" | "chapter";
  activeChapterId: string | null;
}) {
  const [expanded, setExpanded] = React.useState(true);
  const [menu, setMenu] = React.useState<{
    x: number;
    y: number;
    target: ContextTarget;
  } | null>(null);

  React.useEffect(() => {
    function handleClose() {
      setMenu(null);
    }

    window.addEventListener("click", handleClose);
    window.addEventListener("scroll", handleClose);
    return () => {
      window.removeEventListener("click", handleClose);
      window.removeEventListener("scroll", handleClose);
    };
  }, []);

  const activeBook = activePanel === "book";
  const selectedChapter =
    chapters.find((chapter) => chapter.id === activeChapterId) || null;
  const menuTarget = menu?.target ?? null;

  return (
    <div className="h-fit rounded-xl border bg-white shadow-sm">
      <div className="border-b px-4 py-3">
        <div className="text-sm font-semibold text-slate-900">Bộ truyện</div>
      </div>

      <div className="space-y-4 p-4 text-sm">
        <div className="space-y-2">
          <div
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-1.5 font-semibold",
              activeBook ? "bg-slate-100 text-slate-950" : "text-slate-800",
            )}
            onContextMenu={(event) => {
              event.preventDefault();
              setMenu({
                x: event.clientX,
                y: event.clientY,
                target: { type: "book" },
              });
            }}
          >
            <button
              type="button"
              onClick={() => setExpanded((current) => !current)}
              className="inline-flex h-5 w-5 items-center justify-center rounded border border-slate-300 bg-white text-slate-700"
            >
              {expanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
            <BookOpen className="h-4 w-4 text-blue-700" />
            <Link
              href={`?panel=book`}
              className="flex-1 truncate hover:text-blue-700"
            >
              {bookTitle}
            </Link>
            <Link
              href={`/dashboard/books/${bookId}/chapters/create`}
              className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-slate-100"
              title="Thêm chương"
            >
              <Plus className="h-4 w-4" />
            </Link>
          </div>

          {expanded && (
            <div className="ml-4 border-l border-slate-200 pl-4">
              {chapters.length > 0 ? (
                <div className="space-y-1">
                  {chapters.map((chapter) => {
                    const isActive =
                      activePanel === "chapter" &&
                      activeChapterId === chapter.id;
                    return (
                      <div
                        key={chapter.id}
                        className={cn(
                          "flex items-center gap-2 rounded-md px-2 py-1.5",
                          isActive
                            ? "bg-blue-50 text-blue-800"
                            : "text-slate-700",
                        )}
                        onContextMenu={(event) => {
                          event.preventDefault();
                          setMenu({
                            x: event.clientX,
                            y: event.clientY,
                            target: {
                              type: "chapter",
                              chapterId: chapter.id,
                              chapterTitle: chapter.title,
                            },
                          });
                        }}
                      >
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-slate-300 text-[10px]">
                          ▸
                        </span>
                        <Link
                          href={`?panel=chapter&chapterId=${chapter.id}`}
                          className="flex-1 truncate hover:text-blue-700"
                        >
                          Chương {chapter.chapter_number}
                          {chapter.title ? `: ${chapter.title}` : ""}
                        </Link>
                        <button
                          type="button"
                          className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-slate-100"
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            setMenu({
                              x: event.clientX,
                              y: event.clientY,
                              target: {
                                type: "chapter",
                                chapterId: chapter.id,
                                chapterTitle: chapter.title,
                              },
                            });
                          }}
                          title="Trình đơn"
                        >
                          <EllipsisVertical className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-muted-foreground">Chưa có chương nào.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {menu && menuTarget && (
        <div
          className="fixed z-50 min-w-44 rounded-md border bg-white p-1 shadow-lg"
          style={{ left: menu.x, top: menu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          {menuTarget.type === "book" ? (
            <>
              <Link
                href={`?panel=book`}
                className="flex items-center gap-2 rounded px-3 py-2 text-sm hover:bg-slate-100"
                onClick={() => setMenu(null)}
              >
                <PencilLine className="h-4 w-4" /> Sửa truyện
              </Link>
              <Link
                href={`/dashboard/books/${bookId}/chapters/create`}
                className="flex items-center gap-2 rounded px-3 py-2 text-sm hover:bg-slate-100"
                onClick={() => setMenu(null)}
              >
                <Plus className="h-4 w-4" /> Thêm chương
              </Link>
            </>
          ) : (
            <>
              <Link
                href={`?panel=chapter&chapterId=${menuTarget.chapterId}`}
                className="flex items-center gap-2 rounded px-3 py-2 text-sm hover:bg-slate-100"
                onClick={() => setMenu(null)}
              >
                <PencilLine className="h-4 w-4" /> Sửa chương
              </Link>
              <Link
                href={`/dashboard/books/${bookId}/chapters/create`}
                className="flex items-center gap-2 rounded px-3 py-2 text-sm hover:bg-slate-100"
                onClick={() => setMenu(null)}
              >
                <Plus className="h-4 w-4" /> Thêm chương
              </Link>
              <div className="border-t my-1" />
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                onClick={() => {
                  const chapterId = menuTarget.chapterId;
                  setMenu(null);
                  const form = document.getElementById(
                    `delete-chapter-${chapterId}`,
                  ) as HTMLFormElement | null;
                  form?.requestSubmit();
                }}
              >
                <Trash2 className="h-4 w-4" /> Xóa chương
              </button>
            </>
          )}
        </div>
      )}

      {selectedChapter && (
        <div className="sr-only" aria-hidden="true">
          Chương đã chọn {selectedChapter.chapter_number}
        </div>
      )}
    </div>
  );
}
