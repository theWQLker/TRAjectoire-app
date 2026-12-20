import Link from "next/link";
import { notFound } from "next/navigation";
import { signalStrength } from "@/lib/engine/coverage";
import { getOfferSource } from "@/lib/offers";
import { ADS_LISTED, coverageDisclosure, ftSearchLinks, marketScopeLine, signalFromCoverage } from "@/lib/ui";
import { FtSearchLinks } from "@/components/FtSearchLinks";
import { SignalBadge } from "@/components/SignalBadge";
import { AdCard } from "@/components/AdCard";
import { Chip } from "@/components/Chip";
import { SiteHeader } from "@/components/SiteHeader";
import { PageBand } from "@/components/PageBand";
import { sectorLabel } from "@/lib/engine/directions";
import { sharedCountFr } from "@/components/DirectionCard";
import { findDirection, loadResults, offersHref } from "../../display";

export const dynamic = "force-dynamic";

/**
 * Direction detail (bleu nuit redesign, screen 8), composed from REAL fields only. Reads the SAME
 * seams as /results (session → inventory → buildResults) + the offer source.
 *
 * Honesty firewall: NO compatibility % (signal badge only), NO compare/export,
 * skill chips ONLY from labelled offer competences (never raw codes). "Côté
 * autonomie" is intentionally omitted — the only autonomy copy in config is a
 * generic, non-per-direction cost note, so attaching it here would be invented.
 */
export default async function DirectionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ romeCode: string }>;
  searchParams: Promise<{ session?: string }>;
}) {
  const { romeCode } = await params;
  const { session: sessionId } = await searchParams;

  // Same per-session computation as /results (see display.ts loadResults).
  const loaded = await loadResults(sessionId);
  const { results } = loaded;
  const inventory = results.inventory;
  const d = findDirection(results, romeCode);
  if (!d) notFound();

  const depts = inventory.constraints.departements ?? [inventory.constraints.departement];
  // The ads this direction was scored on: every chosen département, newest first.
  const offers = d.market.offers;
  const coverage = await getOfferSource().coverage();
  const scope = marketScopeLine(coverage);
  const disclosure = coverageDisclosure(depts, coverage);

  const signal = signalFromCoverage(signalStrength(d.matchRaritySum));
  // Same rule as the card: the badge follows the bucket, never the zone's ads.
  const showSignal = d.bucketResult.category !== "not_now";

  // Real, labelled requirements aggregated across cached offers (never codes).
  const skillLabels = Array.from(
    new Map(
      offers.flatMap((o) => o.competences).map((c) => [c.code, c.libelle]),
    ).values(),
  ).slice(0, 12);

  const backHref = sessionId ? `/results?session=${sessionId}` : "/results";
  const allOffersHref = offersHref(romeCode, sessionId);
  // Kicker: the direction this role sits in on /results (same per-session
  // computation, cached), else its sector. Never invented.
  const kicker =
    (await loaded.directions()).directions.find((x) => x.roles.some((m) => m.role.romeCode === romeCode))?.name ??
    sectorLabel(romeCode).label;
  const ftLinks = ftSearchLinks(d.romeCode, depts);

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader
        left={
          <Link href={backHref} className="inline-flex min-h-11 items-center text-sm font-medium text-on-field hover:underline">
            ← Mes directions
          </Link>
        }
      />
      <PageBand kicker={kicker} title={d.title} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className={ADS_LISTED ? "grid gap-10 md:grid-cols-2" : "max-w-2xl"}>
          <section className="space-y-5">
            <div className="space-y-2">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-text">
                {showSignal && <SignalBadge signal={signal} />}
                <span>{sharedCountFr(d)}</span>
              </p>
              {d.excludedButSurfaced && (
                <p className="text-sm text-faible">
                  Vous avez écarté ce métier, mais votre profil y colle fort : on le
                  montre quand même.
                </p>
              )}
            </div>

            {/* No cached ad count (decision 2026-11-23: M1853 had 27 cached
                ads against 245 live, read as current demand). The live search,
                one per chosen zone, says what is open today. */}
            {d.marketUnverified ? (
              <p className="text-text">Non vérifié sur le marché.</p>
            ) : d.thinMarketSeeded ? (
              <p className="text-sm text-faible">
                Vous avez les compétences. Ce métier peut aussi recruter hors de
                France Travail, par d&apos;autres canaux.
              </p>
            ) : null}
            <div>
              {ftLinks.length === 1 ? (
                <a
                  href={ftLinks[0].href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center rounded-btn bg-blue px-5 text-sm font-semibold text-white transition-colors hover:bg-blue/90"
                >
                  Voir les offres à {ftLinks[0].zone} ↗<span className="sr-only"> (nouvel onglet)</span>
                </a>
              ) : (
                <FtSearchLinks romeCode={d.romeCode} selected={depts} />
              )}
              <p className="mt-1.5 text-sm text-muted">Sur francetravail.fr, ouvertes aujourd&apos;hui.</p>
              {disclosure && <p className="mt-1 text-xs text-muted">{disclosure}</p>}
            </div>

            {skillLabels.length > 0 && (
              <div>
                <h2 className="font-serif text-lg font-semibold text-navy">Souvent demandé dans les annonces</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Relevées dans les annonces de ce métier de notre relevé. {scope}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {skillLabels.map((l) => (
                    <Chip key={l} variant="skill">
                      {l}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Annonces utilisées pour ce signal: real offers via AdCard. Hidden
              while the cached ads are stale (ADS_LISTED), and never a cached
              count (decision 2026-11-23). */}
          {ADS_LISTED && offers.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-serif text-xl font-semibold text-navy">
                Annonces utilisées pour ce signal
              </h2>
              <ul className="space-y-4">
                {offers.slice(0, 3).map((o) => (
                  <li key={o.id}>
                    <AdCard offer={o} />
                  </li>
                ))}
              </ul>
              {offers.length > 3 && (
                <Link
                  href={allOffersHref}
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-blue hover:underline"
                >
                  Voir toutes ces annonces
                </Link>
              )}
            </section>
          )}
        </div>

        <footer className="mt-12 border-t border-border pt-6 text-sm text-muted">
          Prendre du recul : comparez cette direction à vos autres pistes et
          validez-la par des tests terrain. Vous gardez la décision.
        </footer>
      </main>
    </div>
  );
}
