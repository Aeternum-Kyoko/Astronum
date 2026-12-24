"use client";

import type { ComponentPropsWithoutRef } from "react";

// Use a document navigation here. WebKit can crash during the client-side
// transition from a mounted Kundli workspace to the responsive home page.
export default function MobileHomeLink(props: ComponentPropsWithoutRef<"a">) {
  function rememberChart() {
    const { pathname, search } = window.location;
    if (!/^\/(hi\/)?kundali$/.test(pathname) || !new URLSearchParams(search).has("record")) return;
    try {
      sessionStorage.setItem("astronum-mobile-chart", pathname + search);
    } catch {
      // Navigation still works with storage disabled.
    }
  }
  return <a {...props} onClick={rememberChart} />;
}
