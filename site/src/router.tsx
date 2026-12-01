import { createContext, useContext, useEffect, useState, type AnchorHTMLAttributes, type ReactNode } from "react";

const Path = createContext("/");

export const usePath = () => useContext(Path);

const trim = (path: string) => path.replace(/\/+$/, "") || "/";

export function navigate(to: string): void {
  if (trim(to) === trim(location.pathname) && !to.includes("?")) return;
  history.pushState(null, "", to);
  dispatchEvent(new PopStateEvent("popstate"));
  scrollTo(0, 0);
}

// Pages that were folded into another: old links to them still land on what they held.
const MOVED: Record<string, string> = { "/docs/backdrops": "/docs/components/glass#backdrops" };

function settle(): string {
  const moved = MOVED[trim(location.pathname)];
  if (moved) history.replaceState(null, "", moved);
  return location.pathname;
}

export function Router({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(settle);
  // A link to a section opens at it.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [path]);
  useEffect(() => {
    const read = () => setPath(settle());
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  return <Path.Provider value={trim(path)}>{children}</Path.Provider>;
}

export function Link({ href, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const path = usePath();
  return (
    <a
      href={href}
      aria-current={path === href ? "page" : undefined}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (props.target === "_blank" || props.download !== undefined) return;
        event.preventDefault();
        navigate(href);
      }}
      {...props}
    />
  );
}
