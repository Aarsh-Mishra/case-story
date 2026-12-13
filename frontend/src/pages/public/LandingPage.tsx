// Renders the public Apni Baat introduction.
import type { FocusEvent } from 'react';
import { BrandLink } from '../../components/navigation/BrandLink';
import { LinkButton } from '../../components/ui/LinkButton';
import { Surface } from '../../components/ui/Surface';
import { useScrollStory } from '../../logic/useScrollStory';
import { LandingClosing, LandingLanguages, LandingPeople, LandingPriorities, LandingTrust } from './LandingSections';
import { LandingStory } from './LandingStory';

export function LandingPage() {
  const page = useScrollStory();

  return <main ref={page} className="min-h-screen bg-case-canvas text-case-ink">
    <div data-layer className="flex min-h-svh flex-col bg-case-canvas" onFocus={showWhenFocused}>
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 xl:px-0">
        <BrandLink />
        <nav className="flex items-center gap-2" aria-label="Main navigation">
          <LinkButton variant="quiet" size="compact" to="/login">Sign in</LinkButton>
        </nav>
      </header>

      <section className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 py-8 sm:gap-14 sm:px-6 sm:py-12 xl:px-0 lg:grid-cols-[1.1fr_0.9fr]">
        <div data-reveal className="max-w-xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-case-coral">Your community, heard</p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">A simpler way to resolve community issues.</h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-case-muted sm:text-lg">Tell Mitra what needs attention. Your community team keeps you updated until it’s resolved.</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <LinkButton size="large" className="justify-between gap-8" to="/signup">
              Get started <span aria-hidden="true">→</span>
            </LinkButton>
            <a href="#how-it-works" className="rounded-lg py-3 text-sm font-semibold underline decoration-case-coral decoration-2 underline-offset-4 hover:text-case-coral focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral">See how it works</a>
          </div>
          <p className="mt-6 text-sm text-case-muted">For apartment societies, housing groups, and villages.</p>
          <p className="mt-8 text-xs font-medium text-case-muted">Speak <span aria-hidden="true">·</span> Review <span aria-hidden="true">·</span> Follow through</p>
        </div>

        <Surface data-reveal className="mx-auto flex w-full max-w-md items-end justify-center overflow-hidden px-8 pt-8 sm:px-12 sm:pt-10 lg:max-w-none">
          <div className="flex flex-col items-center">
            <p className="mb-3 rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-case-ink">Hi, I’m Mitra.</p>
            <img className="max-h-[22rem] w-full max-w-xs object-contain object-bottom sm:max-h-[26rem]" src="/mitra.webp" alt="Mitra, your community helper" />
          </div>
        </Surface>
      </section>
    </div>

    <LandingStory />
    <LandingPeople />
    <LandingLanguages />
    <LandingPriorities />
    <LandingTrust />
    <LandingClosing />
  </main>;
}

// The first section stays under the others, so keyboard users need to scroll back to see its links.
function showWhenFocused(event: FocusEvent) {
  if (event.target.matches(':focus-visible')) window.scrollTo({ top: 0 });
}
