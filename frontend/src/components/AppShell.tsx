"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  Radio,
  Settings,
  ShieldCheck,
  Truck,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/broadcasts", label: "방송 목록", icon: Radio },
  { href: "/delivery", label: "직배 목록", icon: Truck },
  { href: "/invoices", label: "거래 명세서", icon: FileText },
  { href: "/settings", label: "설정", icon: Settings },
  { href: "/admin", label: "사용자 승인", icon: ShieldCheck },
] as const;

export function AppShell({
  title,
  scope,
  tools,
  children,
}: {
  title: string;
  scope?: React.ReactNode;
  tools?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-20 border-b border-border bg-surface">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="text-base font-semibold tracking-tight text-ink whitespace-nowrap"
            >
              실시간 판매 도우미
            </Link>
            <nav aria-label="주요 메뉴" className="flex flex-wrap items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  pathname?.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                      active
                        ? "bg-accent-soft text-accent"
                        : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                    }`}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.85} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink-secondary hover:bg-surface-muted hover:text-ink"
            >
              로그인
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-[clamp(1.25rem,1rem+0.55vw,1.65rem)] font-medium tracking-normal text-ink">
            {title}
          </h1>
          {scope ? (
            <div className="flex flex-wrap items-center gap-3 text-sm text-ink-secondary">
              {scope}
            </div>
          ) : null}
        </div>

        {tools ? (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-2.5">
            {tools}
          </div>
        ) : null}

        <div className="rounded-lg border border-border bg-surface">
          {children}
        </div>
      </main>
    </div>
  );
}

