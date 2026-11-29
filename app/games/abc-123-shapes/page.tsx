import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ButtonLink } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/TextLink";
import { Photo, type PhotoId } from "@/components/ui/Photo";
import { Star } from "@/components/ui/Star";
import { FaqList } from "@/components/ui/FaqList";
import { RelatedPages } from "@/components/ui/RelatedPages";
import { ClubCheckoutButton } from "@/components/game/ClubCheckoutButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbSchema, faqSchema, organizationId } from "@/lib/schema";
import { featuredProduct, formatPrice, membership, productPath, products, siteConfig, type BrandColor } from "@/lib/content";
import { optionsFor } from "@/lib/checkout";
import { GAME_PAGE_PATH, PLAY_LOGIN_PATH, PLAY_PATH } from "@/lib/game";
import game from "@/content/game.json";

export const metadata: Metadata = {
  title: { absolute: game.meta.title },
  description: game.meta.description,
  alternates: { canonical: GAME_PAGE_PATH },
  openGraph: { title: game.meta.title, description: game.meta.description, url: GAME_PAGE_PATH },
};

const fills: Record<BrandColor, string> = {
  accent: "bg-accent text-ink",
  mint: "bg-mint text-ink",
  coral: "bg-coral text-ink",
  primary: "bg-primary text-white",
};

export default function GamePage() {
  const club = optionsFor(featuredProduct).find((o) => o.id === "club")!;
  const totalGames = game.worlds.items.reduce((n, w) => n + w.games.length, 0);

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "ABC 123 & Shapes",
            applicationCategory: "EducationalApplication",
            operatingSystem: "Any modern web browser",
            description: game.summary,
            url: new URL(GAME_PAGE_PATH, siteConfig.url).toString(),
            audience: { "@type": "PeopleAudience", suggestedMinAge: 3, suggestedMaxAge: 7 },
            publisher: { "@id": organizationId },
            offers: [
              { "@type": "Offer", name: "Free games", price: "0", priceCurrency: "USD" },
              { "@type": "Offer", name: membership.name, price: membership.price.toFixed(2), priceCurrency: "USD" },
            ],
          },
          breadcrumbSchema([{ name: "Game", path: GAME_PAGE_PATH }]),
          faqSchema(game.faq),
        ]}
      />

      <section aria-labelledby="game-title" className="overflow-hidden bg-surface-alt pb-16 pt-10 sm:pt-14 lg:pb-24">
        <Container className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-display text-lead text-primary">PreK, Kindergarten and 1st grade</p>
            <h1 id="game-title" className="ruled mt-3 text-display font-extrabold text-primary">{game.title}</h1>
            <p className="mt-4 font-display text-h3">{game.tagline}</p>
            <p className="mt-4 max-w-prose text-lead">{game.summary}</p>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
              <ButtonLink href={PLAY_PATH}>Play the free games</ButtonLink>
              <ButtonLink href="#join" variant="light">Unlock all {totalGames} games</ButtonLink>
            </div>
            <ul className="mt-8 space-y-2">
              {game.highlights.map((h) => (
                <li key={h} className="flex items-start gap-3">
                  <Star className="mt-0.5 size-6 shrink-0 text-mint" />
                  {h}
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-6">
            <Photo id="gameHome" ratio="4/3" priority sizes="(min-width: 1024px) 50vw, 100vw" className="-rotate-1 rounded-xl border-2 border-ink shadow-lift" />
          </div>
        </Container>
      </section>

      <Section labelledBy="worlds-title">
        <SectionHeading id="worlds-title" title={game.worlds.heading} intro={game.worlds.intro} />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {game.worlds.items.map((w) => (
            <li key={w.name} className={`flex flex-col rounded-lg border-2 border-ink p-5 shadow-sticker ${fills[w.color as BrandColor]}`}>
              <h3 className="text-h3">{w.name}</h3>
              <p className="text-small font-semibold opacity-90">{w.games.length} games</p>
              <ul className="mt-4 space-y-1.5">
                {w.games.map((g, i) => (
                  <li key={g} className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-current" />
                    <span>
                      {g}
                      {i === 0 && <span className="ml-1 rounded-full bg-surface px-2 py-0.5 text-small font-semibold text-ink">Free</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="deep" labelledBy="screens-title">
        <SectionHeading id="screens-title" title={game.screens.heading} />
        <ul className="mt-10 grid gap-8 md:grid-cols-3">
          {game.screens.items.map((id, i) => (
            <li key={id}>
              <Photo
                id={id as PhotoId}
                ratio="4/3"
                sizes="(min-width: 768px) 33vw, 100vw"
                className={`rounded-xl border-2 border-ink shadow-lift ${i === 1 ? "md:rotate-1" : "md:-rotate-1"}`}
              />
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="accent" id="join" labelledBy="join-title">
        <SectionHeading id="join-title" title={game.join.heading} />
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border-2 border-ink bg-surface p-6 shadow-sticker sm:p-8">
            <h3 className="text-h3">{game.join.free.title}</h3>
            <p className="font-display text-display font-extrabold">$0</p>
            <ul className="mt-4 space-y-2">
              {game.join.free.points.map((pt) => (
                <li key={pt} className="flex items-start gap-3"><Star className="mt-0.5 size-5 shrink-0 text-mint" />{pt}</li>
              ))}
            </ul>
            <ButtonLink href={PLAY_PATH} variant="outline" className="mt-6">Play the free games</ButtonLink>
          </div>
          <div className="rounded-xl border-2 border-ink bg-surface p-6 shadow-sticker sm:p-8 lg:rotate-1">
            <h3 className="text-h3 text-primary">{game.join.club.title}</h3>
            <p className="font-display text-display font-extrabold tabular-nums">
              {formatPrice(membership.price)}<span className="text-lead text-muted">/{membership.interval}</span>
            </p>
            <ul className="mt-4 space-y-2">
              {game.join.club.points.map((pt) => (
                <li key={pt} className="flex items-start gap-3"><Star className="mt-0.5 size-5 shrink-0 text-accent" />{pt}</li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
              <ClubCheckoutButton slug={featuredProduct.slug} option={club} label="Join the Club" />
              <TextLink href={PLAY_LOGIN_PATH} className="inline-flex min-h-11 items-center">{game.join.login}</TextLink>
            </div>
          </div>
        </div>
      </Section>

      <Section labelledBy="game-faq-title">
        <div className="grid gap-10 lg:grid-cols-12">
          <h2 id="game-faq-title" className="text-h2 sm:text-display lg:col-span-4">Questions about the game</h2>
          <div className="lg:col-span-8"><FaqList items={game.faq} /></div>
        </div>
      </Section>

      <RelatedPages
        links={products.slice(0, 2).map((p) => ({ href: productPath(p.slug), title: p.title, body: p.subtitle })).concat([
          { href: "/#free-sample", title: "Free sample pages", body: "Print 5 pages from the book the game is based on." },
        ])}
      />
    </>
  );
}
