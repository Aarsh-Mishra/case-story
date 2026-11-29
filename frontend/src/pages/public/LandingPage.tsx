import { Link } from 'react-router';
import { HomeLink } from '../../components/navigation/HomeLink';

export function LandingPage() {
  return <main className="min-h-screen bg-case-canvas px-4 text-case-ink sm:px-6">
    <header className="mx-auto flex h-16 max-w-6xl items-center justify-between">
      <div className="flex items-center gap-2.5 font-bold tracking-tight">
        <span className="grid h-8 w-8 place-items-center rounded-xl rounded-bl-sm bg-case-coral text-xs text-white">ab</span>
        <span>apni baat</span>
      </div>
      <nav className="flex items-center gap-2" aria-label="Main navigation">
        <HomeLink to="/" />
        <Link className="rounded px-3 py-2 text-sm font-semibold text-case-ink transition-colors hover:text-case-coral focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral" to="/login">Sign in</Link>
      </nav>
    </header>

    <section className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl items-center gap-8 py-8 sm:py-12 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="max-w-xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-case-coral">Your community, heard</p>
        <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">A simpler way to resolve community issues.</h1>
        <p className="mt-4 max-w-lg text-base leading-7 text-case-muted sm:text-lg">Tell Mitra what needs attention. Your community team keeps you updated until it’s resolved.</p>
        <Link className="mt-7 inline-flex min-h-12 items-center justify-between gap-8 rounded-lg bg-case-coral px-5 text-sm font-semibold text-white transition duration-150 hover:bg-orange-700 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-ink motion-reduce:transition-none" to="/signup">
          Get started <span aria-hidden="true">→</span>
        </Link>
        <p className="mt-6 text-sm text-case-muted">For apartment societies, housing groups, and villages.</p>
        <p className="mt-8 text-xs font-medium text-case-muted">Speak <span aria-hidden="true">·</span> Review <span aria-hidden="true">·</span> Follow through</p>
      </div>

      <div className="mx-auto flex w-full max-w-md items-end justify-center overflow-hidden rounded-3xl border border-case-line bg-case-paper px-8 pt-8 shadow-sm sm:px-12 sm:pt-10 lg:max-w-none">
        <div className="flex flex-col items-center">
          <p className="mb-3 rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-case-ink">Hi, I’m Mitra.</p>
          <img className="max-h-[22rem] w-full max-w-xs object-contain object-bottom sm:max-h-[26rem]" src="/mitra.webp" alt="Mitra, your community helper" />
        </div>
      </div>
    </section>
  </main>;
}
