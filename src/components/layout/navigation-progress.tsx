"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useI18n } from "@/components/i18n/i18n-provider";
import { LoadingIndicator } from "@/components/layout/loading-indicator";

export function NavigationProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const { t } = useI18n();
  const [active, setActive] = useState(false);
  const token = useRef(0);
  const shownAt = useRef(0);

  useEffect(() => {
    const current = token.current;
    const wait = Math.max(0, 700 - (Date.now() - shownAt.current));
    const id = window.setTimeout(() => {
      if (token.current === current) setActive(false);
    }, wait);
    return () => window.clearTimeout(id);
  }, [pathname, search]);

  function begin() {
    token.current += 1;
    shownAt.current = Date.now();
    setActive(true);
  }

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = (event.target as Element | null)?.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      begin();
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  if (!active) return null;

  return <LoadingIndicator label={t.common.loading} />;
}
