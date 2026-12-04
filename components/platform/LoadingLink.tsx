"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import NextLink from "next/link";
import Spinner from "./Spinner";

/**
 * Drop-in replacement for next/link: shows a spinner as soon as it is clicked,
 * so the person can see that the navigation has started.
 */
export default function LoadingLink({ children, onClick, target, href, ...props }: ComponentProps<typeof NextLink>) {
  const [clicked, setClicked] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <NextLink
      {...props}
      href={href}
      target={target}
      aria-busy={clicked}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const h = typeof href === "string" ? href : (href.pathname ?? "");
        // Same-page jumps and new tabs never unmount this page, so the spinner is brief there.
        const brief = target === "_blank" || h.startsWith("#") || h.startsWith("/#");
        setClicked(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setClicked(false), brief ? 800 : 8000);
      }}
    >
      {clicked && <Spinner className="mr-1.5 inline-block h-4 w-4 shrink-0 align-text-bottom" />}
      {children}
    </NextLink>
  );
}
