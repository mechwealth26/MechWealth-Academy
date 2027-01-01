"use client";

import { cloneElement, useEffect, useId, useRef, useState, type AriaAttributes, type ReactElement } from "react";
import Link from "next/link";
import { COURSE_STAGES } from "@/data/courses";
import { SERVICES } from "@/data/services";

type SubmenuLink = { href: string; label: string; detail?: string };

export const navigationSubmenus: Partial<Record<string, SubmenuLink[]>> = {
  "/resources": [
    { href: "/resources", label: "Articles" },
    { href: "/resources/short-videos", label: "Short Videos" },
  ],
  "/courses": [
    { href: "/courses", label: "All courses" },
    ...COURSE_STAGES.map(({ slug, title, level }) => ({
      href: `/courses/${slug}`,
      label: title,
      detail: slug === "one-to-one" ? `${level} mentorship` : level,
    })),
  ],
  "/services": [
    { href: "/services", label: "All services" },
    ...SERVICES.map(({ slug, title }) => ({ href: `/services/${slug}`, label: title })),
  ],
};

export default function NavigationSubmenu({ children, label, links, pathname, desktop, onNavigate }: {
  children: ReactElement<AriaAttributes>;
  label: string;
  links: SubmenuLink[];
  pathname: string;
  desktop?: boolean;
  onNavigate?: () => void;
}) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!desktop || !expanded) return;
    const breakpoint = window.matchMedia("(min-width: 80rem)");
    const close = () => setExpanded(false);
    const onOutsidePress = (event: PointerEvent) => {
      if (event.target instanceof Node && !container.current?.contains(event.target)) close();
    };
    breakpoint.addEventListener("change", close);
    document.addEventListener("pointerdown", onOutsidePress);
    return () => {
      breakpoint.removeEventListener("change", close);
      document.removeEventListener("pointerdown", onOutsidePress);
    };
  }, [desktop, expanded]);

  return (
    <div
      ref={container}
      className="relative"
      onPointerEnter={(event) => {
        if (desktop && event.pointerType === "mouse") setExpanded(true);
      }}
      onPointerLeave={(event) => {
        if (desktop && event.pointerType === "mouse" && !event.currentTarget.contains(document.activeElement)) {
          setExpanded(false);
        }
      }}
      onFocus={(event) => {
        if (desktop && !event.currentTarget.contains(event.relatedTarget)) setExpanded(true);
      }}
      onBlur={(event) => {
        if (desktop && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setExpanded(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.defaultPrevented) return;
        if (desktop && event.key === "ArrowDown" && !panel.current?.contains(event.target as Node)) {
          event.preventDefault();
          setExpanded(true);
          requestAnimationFrame(() => panel.current?.querySelector("a")?.focus());
          return;
        }
        if (event.key !== "Escape" || !expanded) return;
        event.preventDefault();
        event.stopPropagation();
        setExpanded(false);
        const trigger = desktop ? container.current?.querySelector("a") : toggle.current;
        trigger?.focus();
      }}
    >
      <div className={`flex items-center ${desktop ? "" : "justify-between"}`}>
        {desktop ? cloneElement(children, { "aria-controls": id, "aria-expanded": expanded }) : children}
        {!desktop && <button
          ref={toggle}
          type="button"
          aria-label={`${label} submenu`}
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded((value) => !value)}
          className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-cream-300 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-gold-400"
        >
          <span aria-hidden className={`size-2 border-b border-r border-current ${expanded ? "rotate-225" : "-translate-y-0.5 rotate-45"}`} />
        </button>}
      </div>
      <ul
        ref={panel}
        id={id}
        hidden={!expanded}
        className={desktop
          ? "absolute left-0 top-full z-10 w-64 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-xl border border-white/10 bg-ink-950 p-2 shadow-xl"
          : "mb-2 ml-7 border-l border-white/10 pl-4"}
      >
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              onNavigate={() => {
                setExpanded(false);
                onNavigate?.();
              }}
              className={`flex min-h-11 flex-col justify-center rounded-md px-3 py-2 text-sm hover:bg-white/5 hover:text-gold-400 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-400 ${pathname === link.href ? "text-gold-400" : "text-cream-100"}`}
            >
              {link.label}
              {link.detail && <>{" "}<span className="text-xs text-copy-secondary">{link.detail}</span></>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
