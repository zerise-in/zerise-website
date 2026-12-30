import Link from "next/link";
import { ZeriseLogo } from "./ZeriseLogo";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--border)] bg-white">
      <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-4 py-8 text-xs tracking-wider text-[var(--muted)] sm:flex-row sm:px-6">
        <Link href="/" aria-label="zérise">
          <ZeriseLogo height={18} forceTheme="light" />
        </Link>

        <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 uppercase">
          <Link
            href="/privacy"
            className="transition-colors hover:text-[var(--fg)]"
          >
            Privacy Guarantee
          </Link>
          <span aria-hidden="true">•</span>
          <Link
            href="/privacy#terms"
            className="transition-colors hover:text-[var(--fg)]"
          >
            Terms
          </Link>
          <span aria-hidden="true">•</span>
          <a
            href="https://instagram.com/zerise.in"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-[var(--fg)]"
          >
            Instagram
          </a>
        </nav>
      </div>
    </footer>
  );
}
