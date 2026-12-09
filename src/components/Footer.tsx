import { CONFIG } from '../config';
import { useI18n } from '../i18n';
import { ReportLink } from './ReportDialog';
import { Logo } from './Logo';
import { GitHubMark } from './GitHubMark';

/** Plain, crawlable URLs (top-level pages) instead of hash-only tabs. */
const EXPLORE_LINKS = [
  { href: './hotspots', label: 'Hotspots' },
  { href: './events', label: 'Events' },
  { href: './timeline', label: 'Timeline' },
  { href: './communities', label: 'Communities' },
  { href: './guides', label: 'Guides' },
] as const;

const TRUST_LINKS = [
  { href: './methodology', label: 'Methodology' },
  { href: './about', label: 'About' },
  { href: './contact', label: 'Contact' },
] as const;

const linkClass = 'w-fit text-sm text-dim underline underline-offset-4 hover:text-ink';

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mt-12 border-t border-rule pt-8 pb-10 text-sm text-dim">
      <div className="flex flex-col gap-8 sm:flex-row sm:justify-between">
        <div className="max-w-xl space-y-2">
          <Logo />
          <p className="leading-relaxed">{t.footer.disclaimer}</p>
          <p className="text-xs leading-relaxed text-faint">{t.footer.extra}</p>
        </div>

        <div className="flex flex-wrap gap-x-12 gap-y-6 self-start">
          <nav aria-label="Site" className="flex flex-col gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-ink uppercase">Explore</h2>
            {EXPLORE_LINKS.map((l) => (
              <a key={l.href} href={l.href} className={linkClass}>
                {l.label}
              </a>
            ))}
          </nav>

          <nav aria-label="Trust and legal" className="flex flex-col gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-ink uppercase">Trust &amp; legal</h2>
            {TRUST_LINKS.map((l) => (
              <a key={l.href} href={l.href} className={linkClass}>
                {l.label}
              </a>
            ))}
            <a href="./privacy.html" className={linkClass}>
              {t.footer.privacy}
            </a>
          </nav>

          <div className="flex flex-col gap-2">
            <a
              href={CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-semibold whitespace-nowrap text-ink ring-1 ring-rule hover:ring-dim"
            >
              <GitHubMark className="size-4" />
              {t.footer.source}
            </a>
            <ReportLink kind="translation" className={`${linkClass} text-left`}>
              {t.footer.translation}
            </ReportLink>
          </div>
        </div>
      </div>
    </footer>
  );
}
