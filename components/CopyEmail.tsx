"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons/ui";

export function CopyEmail({ email, className = "", magnetic = false }: { email: string; className?: string; magnetic?: boolean }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard?.writeText(email).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        })
      }
      className={className}
      data-magnetic={magnetic || undefined}
      aria-label={copied ? "Email copied" : `Copy email address ${email}`}
    >
      {copied ? <CheckIcon key="check" className="pop h-4 w-4" /> : <CopyIcon key="copy" className="h-4 w-4" />}
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
