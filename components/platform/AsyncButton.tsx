"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from "react";
import Spinner from "./Spinner";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  /** May be async: the spinner shows until the returned promise settles. */
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void | Promise<unknown>;
  /** Externally controlled loading flag (e.g. a `saving` state). */
  loading?: boolean;
  /** Optional text shown while loading (defaults to the normal children). */
  loadingText?: ReactNode;
  /** Minimum time the spinner stays visible, so even instant actions are noticed. */
  minMs?: number;
};

/**
 * Button that shows a spinner and blocks double-clicks as soon as it is clicked,
 * until its (async) action finishes.
 */
export default function AsyncButton({
  onClick,
  loading = false,
  loadingText,
  minMs = 500,
  disabled,
  type = "button",
  className = "",
  children,
  ...rest
}: Props) {
  const [pending, setPending] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const busy = pending || loading;

  const handleClick = async (e: MouseEvent<HTMLButtonElement>) => {
    if (busy) return e.preventDefault();
    if (!onClick) return;
    setPending(true);
    const started = Date.now();
    try {
      await onClick(e);
    } finally {
      const wait = minMs - (Date.now() - started);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      if (alive.current) setPending(false);
    }
  };

  return (
    <button
      {...rest}
      type={type}
      aria-busy={busy}
      disabled={disabled || busy}
      onClick={handleClick}
      className={`${className} ${busy ? "!cursor-wait" : ""}`}
    >
      {busy && <Spinner className="h-3.5 w-3.5 shrink-0" />}
      {busy && loadingText ? loadingText : children}
    </button>
  );
}
