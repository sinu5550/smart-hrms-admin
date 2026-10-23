"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export function PasswordInput({ className = "", ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative block w-full min-w-0" style={{ position: "relative", width: "100%" }}>
      <input {...props} type={visible ? "text" : "password"} className={`box-border block w-full min-w-0 ${className} pr-11`} style={{ boxSizing: "border-box", display: "block", width: "100%" }} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 transition hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: "2.5rem", display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        {visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
      </button>
    </div>
  );
}
