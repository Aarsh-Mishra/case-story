// Shows the key numbers for a person's role at the top of their home page.
import { Surface } from '../../components/ui/Surface';
import { countForRole, countOpenByCategory, type IssueNumber } from '../../logic/issueNumbers';
import type { Issue, Role } from '../../models';

export function IssueNumbers({ role, issues }: { role: Role; issues: Issue[] }) {
  const numbers = countForRole(role, issues);
  const categories = role === 'coordinator' ? countOpenByCategory(issues) : [];
  const tileColumns = {
    resident: 'grid-cols-3',
    responder: 'grid-cols-2 sm:grid-cols-4',
    // With no open issues there is no chart beside the tiles.
    coordinator: categories.length ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4',
  }[role];

  return <section className="mb-4 grid gap-3 sm:mb-6 lg:grid-flow-col lg:auto-cols-fr" aria-label="Your numbers">
    <dl className={`grid gap-3 ${tileColumns}`}>
      {numbers.map((item) => <NumberTile key={item.label} item={item} />)}
    </dl>
    {categories.length > 0 && <CategoryBars categories={categories} />}
  </section>;
}

function NumberTile({ item }: { item: IssueNumber }) {
  const color = item.needsAttention && item.count > 0 ? 'border-amber-200 bg-amber-50' : 'border-case-line bg-case-paper';

  return <div className={`flex flex-col-reverse justify-end rounded-2xl border p-3 sm:p-4 ${color}`}>
    <dt className="mt-1 text-xs leading-4 text-case-muted sm:text-sm">{item.label}</dt>
    <dd className="text-2xl font-semibold tracking-tight sm:text-3xl">{item.count}</dd>
  </div>;
}

function CategoryBars({ categories }: { categories: IssueNumber[] }) {
  const largest = categories[0].count;

  return <Surface className="p-4">
    <h2 className="text-sm font-semibold">Open issues by type</h2>
    <ul className="mt-3 space-y-2">
      {categories.map((category) => <li key={category.label} className="grid grid-cols-[8.5rem_1fr_1.5rem] items-center gap-3 text-sm">
        <span className="truncate text-case-muted">{category.label}</span>
        <span className="h-2.5 rounded-r bg-case-coral" style={{ width: `${category.count / largest * 100}%` }} aria-hidden="true" />
        <span className="text-right font-semibold tabular-nums">{category.count}</span>
      </li>)}
    </ul>
  </Surface>;
}
