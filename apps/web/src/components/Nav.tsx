import { useEffect, useRef, useState } from "react";
import { Logo } from "./Logo";
import { DATA_LICENSING } from "../lib/routes";
import "./Nav.css";

/** Solutions is a dropdown of the five products (Bill, 2026-12-01). */
export const SOLUTIONS = [
  { label: "App Development", href: "/solutions#apps" },
  { label: "AI Twins", href: "/solutions#twins" },
  { label: "Twin Media", href: "/twin-media" },
  { label: "Consulting", href: "/solutions#consulting" },
  { label: "Data Licensing", href: DATA_LICENSING.path },
];
const LINKS = [
  { label: "How it works", href: "/#how" },
  { label: "Industries", href: "/#industries" },
  { label: "Why XAPPX", href: "/#why" },
];
const here = typeof window !== "undefined" ? window.location.pathname.replace(/\/+$/, "") : "";
const onSolutions = here === "/solutions" || SOLUTIONS.some((s) => s.href.split("#")[0] === here);

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the dropdown on outside click or Escape.
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [menu]);

  return (
    <header className={"nav" + (scrolled ? " nav--scrolled" : "")}>
      <div className="container nav__in">
        <a className="nav__logo" href="/" aria-label="XAPPX home">
          <Logo height={50} />
        </a>
        <nav className="nav__links" aria-label="Primary">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} aria-current={l.href === here ? "page" : undefined}>{l.label}</a>
          ))}
          <div className={"nav__menu" + (menu ? " is-open" : "")} ref={menuRef} onMouseEnter={() => setMenu(true)} onMouseLeave={() => setMenu(false)}>
            <button
              type="button" className="nav__menu-btn" aria-haspopup="true" aria-expanded={menu} aria-current={onSolutions ? "page" : undefined}
              onClick={() => setMenu(true)}
            >
              Solutions <span className="nav__chev" aria-hidden="true">⌄</span>
            </button>
            <div className="nav__dropdown" role="menu" aria-label="Solutions">
              <a role="menuitem" href="/solutions" className="nav__dropdown-all">All solutions</a>
              {SOLUTIONS.map((s) => (
                <a role="menuitem" key={s.href} href={s.href} aria-current={s.href.split("#")[0] === here && s.href !== "/solutions#apps" ? "page" : undefined}>{s.label}</a>
              ))}
            </div>
          </div>
        </nav>
        <div className="nav__actions">
          <a className="nav__signin" href="/admin">Sign in</a>
        </div>
        <button
          className="nav__burger"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span /><span /><span />
        </button>
      </div>
      {open && (
        <div className="nav__mobile">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</a>
          ))}
          <a href="/solutions" onClick={() => setOpen(false)}>Solutions</a>
          <div className="nav__mobile-sub">
            {SOLUTIONS.map((s) => <a key={s.href} href={s.href} onClick={() => setOpen(false)}>{s.label}</a>)}
          </div>
          <a href="/admin">Sign in</a>
        </div>
      )}
    </header>
  );
}
