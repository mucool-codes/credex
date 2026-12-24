import Link from "next/link";
import { PARENT_NAME, PRODUCT_NAME } from "@/lib/brand";

export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#2541b2" />
      <path d="M7 11h18M7 16h12M7 21h6" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="23.5" cy="21" r="3" fill="#9fe8b4" />
    </svg>
  );
}

export function SiteHeader({ cta = true }: { cta?: boolean }) {
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <div className="card relative mx-auto flex max-w-6xl items-center justify-between overflow-hidden !rounded-full py-2 pl-4 pr-2 sm:pl-5">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
          <LogoMark />
          {PRODUCT_NAME}
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm font-medium text-muted-foreground sm:inline">by {PARENT_NAME}</span>
          {cta && (
            <a href="#calculator" className="btn btn-primary h-10 px-5">
              Start
            </a>
          )}
        </div>
        <span aria-hidden="true" className="scroll-progress absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 bg-signal" />
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-ink/10 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 text-sm text-muted-foreground sm:flex-row">
        <p className="flex items-center gap-2">
          <LogoMark className="size-5" />
          {PRODUCT_NAME} is a free tool by {PARENT_NAME}.
        </p>
        <p>Prices are list prices from provider pages and may change.</p>
      </div>
    </footer>
  );
}
