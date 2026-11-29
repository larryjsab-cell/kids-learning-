import { Section } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { Photo } from "@/components/ui/Photo";
import { Star } from "@/components/ui/Star";
import { homeContent } from "@/lib/content";
import { GAME_PAGE_PATH, PLAY_PATH } from "@/lib/game";

export function GameBand() {
  const { game } = homeContent;
  return (
    <Section labelledBy="game-band-title">
      <div className="grid items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h2 id="game-band-title" className="ruled text-h2 text-primary sm:text-display">{game.heading}</h2>
          <p className="mt-5 max-w-prose text-lead">{game.body}</p>
          <ul className="mt-6 space-y-2">
            {game.points.map((pt) => (
              <li key={pt} className="flex items-start gap-3"><Star className="mt-0.5 size-6 shrink-0 text-mint" />{pt}</li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
            <ButtonLink href={PLAY_PATH}>{game.play}</ButtonLink>
            <ButtonLink href={GAME_PAGE_PATH} variant="light">{game.more}</ButtonLink>
          </div>
        </div>
        <div className="lg:col-span-6">
          <Photo id="gameTrace" ratio="4/3" sizes="(min-width: 1024px) 50vw, 100vw" className="rotate-1 rounded-xl border-2 border-ink shadow-lift" />
        </div>
      </div>
    </Section>
  );
}
