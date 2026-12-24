import { CONFIG } from '../config';
import { useI18n } from '../i18n';
import { ReportLink } from './ReportDialog';
import { Logo } from './Logo';
import { GitHubMark } from './GitHubMark';

/** Plain, crawlable URLs (top-level pages) instead of hash-only tabs. */
const EXPLORE_LINKS = [
  { href: './hotspots', key: 'hotspots' },
  { href: './events', key: 'events' },
  { href: './timeline', key: 'timeline' },
  { href: './communities', key: 'communities' },
  { href: './guides', key: 'guides' },
] as const;

const TRUST_LINKS = [
  { href: './methodology', key: 'methodology' },
  { href: './about', key: 'about' },
  { href: './contact', key: 'contact' },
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
          <nav aria-label={t.why.footerExplore} className="flex flex-col gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-ink uppercase">{t.why.footerExplore}</h2>
            {EXPLORE_LINKS.map((l) => (
              <a key={l.href} href={l.href} className={linkClass}>
                {t.nav[l.key]}
              </a>
            ))}
          </nav>

          <nav aria-label={t.why.footerTrustLegal} className="flex flex-col gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-ink uppercase">{t.why.footerTrustLegal}</h2>
            {TRUST_LINKS.map((l) => (
              <a key={l.href} href={l.href} className={linkClass}>
                {t.nav[l.key]}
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
            {CONFIG.sponsorUrl && (
              <a href={CONFIG.sponsorUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {t.footer.sponsor}
              </a>
            )}
            <ReportLink kind="translation" className={`${linkClass} text-left`}>
              {t.footer.translation}
            </ReportLink>
          </div>
        </div>
      </div>
    </footer>
  );
}
