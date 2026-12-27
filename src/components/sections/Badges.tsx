import { badgeCount, badgeGroups, league } from '@/data/badges';
import { elsewhere } from '@/data/profile';
import { formatNumber } from '@/lib/history';

const publicProfile = elsewhere.find(({ label }) => label === 'Google Skills')!;

export function Badges() {
  return (
    <section aria-labelledby="badges-title" className="page later pt-24 [--tall:1290px] [--wide:900px] md:pt-40">
      <div className="grid gap-x-6 gap-y-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 id="badges-title" className="text-2xl">{badgeCount} Google Skills badges</h2>
          <p className="mt-3 text-soft">{league.name}, with {formatNumber(league.points)} points.</p>
          <a href={publicProfile.href} target="_blank" rel="noopener" className="link mt-2 inline-flex min-h-11 items-center">Check them on my public profile</a>
        </div>
        <div className="space-y-10 md:col-span-7 md:col-start-6">
          {badgeGroups.map(({ name, badges }) => (
            <div key={name}>
              <h3>{name}</h3>
              <ul className="mt-2">
                {badges.map(({ title, date }) => (
                  <li key={title} className="flex items-baseline justify-between gap-6 border-t border-line py-2">
                    <span>{title}</span>
                    <time className="shrink-0 text-sm text-soft">{date}</time>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
