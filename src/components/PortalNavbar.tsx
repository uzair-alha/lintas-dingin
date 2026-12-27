"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowUpRight } from "lucide-react";

interface PortalNavbarProps {
  activePath: "/pantau" | "/admin";
}

const PORTAL_LINKS: Array<{ label: string; href: "/" | "/beranda" | "/pantau" }> = [
  { label: "Ringkasan sistem", href: "/" },
  { label: "Beranda", href: "/beranda" },
  { label: "Pantau pengiriman", href: "/pantau" },
];

export function PortalNavbar({ activePath }: PortalNavbarProps) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--hairline)] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-[1360px] items-center justify-between gap-4 px-6 md:px-10">
        {/* Wordmark linking to landing */}
        <Link
          href="/beranda"
          className="flex shrink-0 items-center gap-3 text-[var(--ink)] transition-colors hover:opacity-90"
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="20" height="20" x="2" y="2" rx="3" fill="#0a2239" />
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
        </Link>

        {/* Desktop nav */}
        <nav
          className="hidden items-center gap-6 md:flex"
          aria-label="Navigasi portal"
        >
          {PORTAL_LINKS.map((link) => {
            const isActive = link.href === activePath;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={`relative whitespace-nowrap py-1 text-[14px] transition-colors ${
                  isActive
                    ? "font-medium text-[var(--ink)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                <span>{link.label}</span>
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-[2px] h-[2px] rounded-full bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
          <Link
            href="/beranda#penawaran"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--navy)] px-5 text-[13px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)]"
          >
            <span>Minta penawaran</span>
            <ArrowUpRight size={15} strokeWidth={1.6} />
          </Link>
        </nav>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--hairline-strong)] text-[var(--ink)] transition-colors md:hidden"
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
        <div className="border-t border-[var(--hairline)] bg-white px-6 py-5 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Navigasi seluler portal">
            {PORTAL_LINKS.map((link) => {
              const isActive = link.href === activePath;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex h-11 items-center justify-between border-b border-[var(--hairline)] text-[15px] ${
                    isActive
                      ? "font-medium text-[var(--accent)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                  )}
                </Link>
              );
            })}
            <Link
              href="/beranda#penawaran"
              onClick={() => setOpen(false)}
              className="mt-4 inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--navy)] px-5 text-[14px] font-medium text-white"
            >
              <span>Minta penawaran</span>
              <ArrowUpRight size={15} strokeWidth={1.6} />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
