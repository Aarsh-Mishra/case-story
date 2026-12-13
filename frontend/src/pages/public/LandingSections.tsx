// Explains who the app is for, its languages, priorities, and safety rules on the landing page.
import type { ReactNode } from 'react';
import { LinkButton } from '../../components/ui/LinkButton';
import { languages } from '../../models';

const people = [
  { name: 'Residents', need: 'Speak instead of filling in a form.', features: ['Report a problem by voice', 'Join a neighbour’s report of the same problem', 'Follow each update and confirm the repair'] },
  { name: 'Coordinators', need: 'See everything in one place.', features: ['One list, most serious first', 'A suggested worker for each job', 'Overdue repairs clearly marked'] },
  { name: 'Repair workers', need: 'Speak the update instead of typing it.', features: ['Hear each job read aloud', 'Say if it is done, delayed, or needs an answer', 'Hear why a repair was sent back'] },
];

const priorities = [
  { name: 'Emergency', time: '1 hour', example: 'Someone stuck in a lift, fire, a gas leak, or sparking wires', color: 'bg-red-700 text-white' },
  { name: 'Urgent', time: '8 hours', example: 'No water, no electricity, flooding, or a lift that has stopped', color: 'bg-orange-100 text-orange-900' },
  { name: 'Normal', time: '3 days', example: 'Everything else, such as a dripping tap', color: 'border border-case-line bg-case-canvas text-case-ink' },
];

const aiTasks = ['Turns speech into words', 'Works out what the person meant and how serious it sounds', 'Translates between people', 'Speaks Mitra’s replies'];
const ruleTasks = ['Choose Mitra’s next question', 'Double-check for danger and set the deadline', 'Find similar reports and the best worker', 'Save only after a clear yes'];

const fallbacks = [
  { problem: 'The connection drops', answer: 'Your words are kept. Tap “Try again”.' },
  { problem: 'The voice service is down', answer: 'The browser listens instead, or you can type.' },
  { problem: 'The AI does not answer', answer: 'A second AI model steps in, then our own word rules.' },
];

export function LandingPeople() {
  return <Section title="Three people. One shared story.">
    <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-case-line">
      {people.map((person) => <div key={person.name} data-reveal className="md:px-8 md:first:pl-0 md:last:pr-0">
        <h3 className="text-sm font-semibold text-case-coral">{person.name}</h3>
        <p className="mt-2 text-xl font-semibold leading-snug tracking-tight">{person.need}</p>
        <TaskList tasks={person.features} />
      </div>)}
    </div>
  </Section>;
}

export function LandingLanguages() {
  return <Section title="Speak your language. They hear theirs." className="bg-case-coral text-white">
    <p className="mt-4 max-w-xl text-pretty text-base leading-7 sm:text-lg">Report in English, and the worker can hear it in Hindi. Mixing Hindi and English is fine too.</p>
    <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4 lg:grid-cols-6" aria-label="Languages Mitra speaks">
      {Object.entries(languages).map(([code, language]) => <li key={code} data-reveal>
        <span lang={code} className="block text-2xl font-semibold leading-snug sm:text-3xl">{language.label}</span>
        {language.label !== language.name && <span className="text-sm">{language.name}</span>}
      </li>)}
    </ul>
    <p className="mt-10 border-t border-white/30 pt-5">Can’t speak right now? Every voice step also works by tapping and typing.</p>
  </Section>;
}

export function LandingPriorities() {
  return <Section title="Danger goes to the front." className="bg-case-paper">
    <p className="mt-4 max-w-xl text-pretty leading-7 text-case-muted">The app looks for danger in what people say, and gives every repair a target time.</p>
    <dl className="mt-10 grid gap-4 md:grid-cols-3">
      {priorities.map((priority) => <div key={priority.name} data-reveal className={`rounded-2xl p-6 ${priority.color}`}>
        <dt className="font-semibold">{priority.name}</dt>
        <dd className="mt-3 text-4xl font-semibold tracking-tight">{priority.time}</dd>
        <dd className="mt-3 leading-6">{priority.example}</dd>
      </div>)}
    </dl>
    <p className="mt-5 text-sm leading-6 text-case-muted">In an emergency, Mitra tells people to call 112 or their security. The app does not make that call for them.</p>
  </Section>;
}

export function LandingTrust() {
  return <Section title="The AI listens. Our rules decide.">
    <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-16">
      <div data-reveal>
        <h3 className="text-xl font-semibold tracking-tight">What the AI does</h3>
        <TaskList tasks={aiTasks} />
      </div>
      <div data-reveal>
        <h3 className="text-xl font-semibold tracking-tight">What our rules do</h3>
        <TaskList tasks={ruleTasks} />
      </div>
    </div>
    <h3 className="mt-14 text-xl font-semibold tracking-tight">And when something fails</h3>
    <dl className="mt-4 border-t border-case-line">
      {fallbacks.map((fallback) => <div key={fallback.problem} data-reveal className="grid gap-1 border-b border-case-line py-4 md:grid-cols-2 md:gap-16">
        <dt className="font-semibold">{fallback.problem}</dt>
        <dd className="text-case-muted">{fallback.answer}</dd>
      </div>)}
    </dl>
  </Section>;
}

export function LandingClosing() {
  return <footer data-layer className="rounded-t-[2rem] bg-case-ink px-4 text-white sm:px-6">
    <div className="mx-auto max-w-6xl py-16 sm:py-20">
      <h2 data-reveal className="max-w-2xl text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Something broken? Just say it.</h2>
      <LinkButton size="large" className="mt-7" to="/signup">Create your account</LinkButton>
      <div className="mt-14 grid gap-4 border-t border-white/20 pt-6 text-sm leading-6 text-white/80 md:grid-cols-2 md:gap-16">
        <p>Apni Baat is a working prototype. It is not connected to any government or emergency service.</p>
        <p>The app does not store voice recordings. Sarvam AI processes speech when its voice service is on.</p>
      </div>
    </div>
  </footer>;
}

function Section({ title, className = 'bg-case-canvas', children }: { title: string; className?: string; children: ReactNode }) {
  return <section data-layer className={`flex flex-col justify-center rounded-t-[2rem] px-4 py-16 motion-safe:min-h-svh sm:px-6 sm:py-24 ${className}`}>
    <div className="mx-auto w-full max-w-6xl">
      <h2 data-reveal className="max-w-2xl text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h2>
      {children}
    </div>
  </section>;
}

function TaskList({ tasks }: { tasks: string[] }) {
  return <ul className="mt-5 space-y-3 text-case-muted">
    {tasks.map((task) => <li key={task} className="flex gap-3 leading-6">
      <span className="font-semibold text-case-sage" aria-hidden="true">✓</span>{task}
    </li>)}
  </ul>;
}
