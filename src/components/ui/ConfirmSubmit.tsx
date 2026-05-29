"use client";

import React from "react";
import { Button } from "./button";

type Props = {
  formId: string;
  confirmText?: string;
  children?: React.ReactNode;
  className?: string;
};

export default function ConfirmSubmit({
  formId,
  confirmText = "Are you sure?",
  children,
  className,
}: Props) {
  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    const ok = confirm(confirmText);
    if (!ok) return;
    const form = document.getElementById(formId) as HTMLFormElement | null;
    if (form) form.requestSubmit();
  }

  return (
    <Button onClick={handleClick} className={className}>
      {children}
    </Button>
  );
}
