"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowUpRight } from "lucide-react";

const ANCHOR_LINKS = [
  { label: "Layanan", href: "#layanan" },
  { label: "Profil suhu", href: "#suhu" },
  { label: "Armada", href: "#armada" },
  { label: "Rute", href: "#rute" },
  { label: "Alur kerja", href: "#alur" },
];

const ROUTE_LINKS = [{ label: "Pantau", href: "/pantau" }];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 48);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const solid = scrolled || open;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        solid
          ? "border-b border-[var(--hairline)] bg-white/95 backdrop-blur-md"
          : "border-b border-white/10 bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-18 max-w-[1360px] items-center justify-between gap-4 px-6 md:px-10">
        {/* Wordmark */}
        <a
          href="#"
          className={`flex shrink-0 items-center gap-3 transition-colors ${
            solid ? "text-[var(--ink)]" : "text-white"
          }`}
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="2"
              y="2"
              width="20"
              height="20"
              rx="3"
              fill={solid ? "#0a2239" : "rgba(255,255,255,0.14)"}
              stroke={solid ? "none" : "rgba(255,255,255,0.35)"}
              strokeWidth="1.2"
            />
            <path
              d="M7.5 15.5L12 7.5L16.5 15.5"
              stroke="#ffffff"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="15.5" r="1.4" fill="#38bdf8" />
          </svg>
          <span className="whitespace-nowrap text-[19px] font-semibold tracking-[-0.025em] sm:text-[20px]">
            Lintas Dingin
          </span>
        </a>

        {/* Desktop nav */}
        <nav
          className="hidden items-center gap-4 lg:flex xl:gap-7"
          aria-label="Navigasi utama"
        >
          {ANCHOR_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap text-[13.5px] transition-colors xl:text-[14px] ${
                solid
                  ? "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  : "text-white/85 hover:text-white"
              }`}
            >
              {link.label}
            </a>
          ))}
          <span
            className={`h-4 w-[1px] ${
              solid ? "bg-[var(--hairline-strong)]" : "bg-white/25"
            }`}
            aria-hidden="true"
          />
          {ROUTE_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap text-[13.5px] font-medium transition-colors xl:text-[14px] ${
                solid
                  ? "text-[var(--ink)] hover:text-[var(--accent)]"
                  : "text-white hover:text-[var(--accent-ice)]"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <a
            href="#penawaran"
            className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 text-[13px] font-medium transition-colors ${
              solid
                ? "bg-[var(--navy)] text-white hover:bg-[var(--navy-surface)]"
                : "bg-white text-[var(--navy)] hover:bg-slate-100"
            }`}
          >
            <span>Minta penawaran</span>
            <ArrowUpRight size={15} strokeWidth={1.6} />
          </a>
        </nav>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors lg:hidden ${
            solid
              ? "border-[var(--hairline-strong)] text-[var(--ink)]"
              : "border-white/30 text-white"
          }`}
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
        >
          {open ? (
            <X size={18} strokeWidth={1.5} />
          ) : (
            <Menu size={18} strokeWidth={1.5} />
          )}
        </button>
      </div>

      {open && (
        <div className="border-t border-[var(--hairline)] bg-white px-6 py-5 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Navigasi seluler">
            {ANCHOR_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex h-11 items-center border-b border-[var(--hairline)] text-[15px] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                {link.label}
              </a>
            ))}
            {ROUTE_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex h-11 items-center justify-between border-b border-[var(--hairline)] text-[15px] font-medium text-[var(--ink)] hover:text-[var(--accent)]"
              >
                <span>{link.label}</span>
                <ArrowUpRight size={15} strokeWidth={1.5} />
              </Link>
            ))}
            <a
              href="#penawaran"
              onClick={() => setOpen(false)}
              className="mt-4 inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--navy)] px-5 text-[14px] font-medium text-white"
            >
              <span>Minta penawaran</span>
              <ArrowUpRight size={15} strokeWidth={1.6} />
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
