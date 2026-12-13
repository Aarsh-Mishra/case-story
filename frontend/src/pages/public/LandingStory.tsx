// Tells one repair as four short conversations on the landing page.
import type { CSSProperties, ReactNode } from 'react';
import { Surface } from '../../components/ui/Surface';

const badgeClassName = 'rounded-full px-2.5 py-1 text-xs font-semibold';

export function LandingStory() {
  return <section id="how-it-works" data-layer className="rounded-t-[2rem] bg-case-paper px-4 py-16 sm:px-6 sm:py-24">
    <div className="mx-auto max-w-6xl">
      <h2 data-reveal className="max-w-2xl text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">One leaking pipe, from “it’s broken” to “it’s fixed”.</h2>
      <p data-reveal className="mt-3 text-base text-case-muted">An example of how a repair moves through Apni Baat.</p>

      <ol className="mt-12 space-y-8 [--reveal-gap:350ms] motion-safe:space-y-[30svh] sm:mt-16">
        <Step number={1} person="Resident" title="Say what is wrong" text="Mitra reads the report back. Change your mind at any time. Nothing is sent without your yes.">
          <Speech>Water is leaking from a pipe near C Block parking.</Speech>
          <Speech mitra>You said: Water is leaking from a pipe. Place: C Block parking. Should I send this?</Speech>
          <Speech>No, sorry, it is D Block parking.</Speech>
          <Speech mitra>You said: Water is leaking from a pipe. Place: D Block parking. Should I send this?</Speech>
          <Speech>Yes, send it.</Speech>
        </Step>

        <Step number={2} person="Coordinator" title="Assign the right worker" text="Every report lands in one list, with emergencies first. The app suggests the least busy worker with the right skill.">
          <Surface data-reveal className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">Water is leaking from a pipe</p>
                <p className="mt-1 text-sm text-case-muted">D Block parking</p>
              </div>
              <span className={`${badgeClassName} bg-amber-50 text-amber-800`}>Submitted</span>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-case-line pt-4">
              <p className="text-sm text-case-muted">Best match: <span className="font-semibold text-case-ink">the plumber</span></p>
              <span className={`${badgeClassName} bg-green-50 text-green-800`}>✓ Assigned in one tap</span>
            </div>
          </Surface>
        </Step>

        <Step number={3} person="Worker" title="Update by speaking" text="The worker hears the job and answers in their own language. Mitra translates it for the resident.">
          <Speech mitra lang="hi" meaning="D Block parking: water is leaking from a pipe. What is the update?">D Block parking: पाइप से पानी लीक हो रहा है। क्या update है?</Speech>
          <Speech lang="hi" meaning="The pipe joint was loose. I tightened it. The work is done.">पाइप का joint ढीला था, टाइट कर दिया, काम हो गया।</Speech>
        </Step>

        <Step number={4} person="Resident" title="You decide if it is fixed" text="A repair is confirmed only when the resident says so. A no sends it back, and the worker hears why.">
          <Speech mitra>The team says: The pipe joint was loose and has been tightened. Is it fixed now?</Speech>
          <div data-reveal className="grid gap-4 pt-2 sm:grid-cols-2">
            <Outcome answer="No, it is still leaking near the wall." label="Back to the worker" color="bg-sky-50 text-sky-800" />
            <Outcome answer="Yes, it is fixed now." label="Confirmed by resident" color="bg-green-700 text-white" />
          </div>
        </Step>
      </ol>
    </div>
  </section>;
}

interface StepProps {
  number: number;
  person: string;
  title: string;
  text: string;
  children: ReactNode;
}

function Step({ number, person, title, text, children }: StepProps) {
  return <li
    data-layer="card"
    style={{ '--layer-top': `${number}rem` } as CSSProperties}
    className="grid content-center gap-6 rounded-3xl border border-case-line bg-case-canvas p-4 shadow-xl motion-safe:min-h-[calc(100svh-5rem)] sm:p-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16"
  >
    <div className="flex gap-4">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-case-coral font-semibold text-white" aria-hidden="true">{number}</span>
      <div className="max-w-sm">
        <p className="text-sm font-semibold text-case-coral">{person}</p>
        <h3 className="mt-1 text-2xl font-semibold tracking-tight lg:text-4xl">{title}</h3>
        <p className="mt-2 leading-7 text-case-muted lg:mt-4 lg:text-lg">{text}</p>
      </div>
    </div>
    <div className="min-w-0 space-y-3 lg:space-y-4 lg:text-lg">{children}</div>
  </li>;
}

interface SpeechProps {
  mitra?: boolean;
  lang?: string;
  meaning?: string;
  children: ReactNode;
}

function Speech({ mitra = false, lang, meaning, children }: SpeechProps) {
  const color = mitra ? 'rounded-bl-sm border border-case-line bg-case-paper' : 'ml-auto rounded-br-sm bg-case-coral text-white';

  return <div data-reveal className={`w-fit max-w-[88%] rounded-2xl px-4 py-3 leading-6 ${color}`}>
    {mitra && <p className="text-xs font-semibold text-case-coral">Mitra</p>}
    <p lang={lang}>{children}</p>
    {meaning && <p className={`mt-1 text-sm ${mitra ? 'text-case-muted' : 'text-white/90'}`}>{meaning}</p>}
  </div>;
}

function Outcome({ answer, label, color }: { answer: string; label: string; color: string }) {
  return <Surface className="flex flex-col items-start justify-between gap-4 p-4">
    <p className="font-medium leading-6">“{answer}”</p>
    <span className={`${badgeClassName} ${color}`}>{label}</span>
  </Surface>;
}
