import Image, { type StaticImageData } from 'next/image';
import type { ReactNode } from 'react';
import busAdmin from '@/assets/projects/busadmin.jpg';
import busMap from '@/assets/projects/busmap.jpg';
import forensi from '@/assets/projects/forensi.jpg';
import zeroTrust from '@/assets/projects/zerotrust.jpg';
import { CardPile } from '@/components/CardPile';
import { PacketLab } from '@/components/PacketLab';
import { ProjectThread } from '@/components/ProjectThread';
import { previews } from '@/data/previews';
import { projects } from '@/data/projects';
import { work } from '@/data/work';

/** What fills the top of each card. MirrorSync has no screenshot, so it gets its own packets to break. */
const pictures: Readonly<Record<string, ReactNode>> = {
  zerotrust: <Shot image={zeroTrust} alt="Attack graph linking identities, sessions, policies and sensitive resources" className="object-left" />,
  mirror: <div className="h-full px-4 pt-4"><PacketLab /></div>,
  bus: (
    <div className="grid h-full grid-cols-2 grid-rows-[minmax(0,1fr)] gap-0.5 bg-line">
      <Shot image={busMap} alt="Student view, with made-up data: the bus on a map, seven minutes from the stop" className="object-bottom" half />
      <Shot image={busAdmin} alt="Admin view, with made-up data: editing the stops of a bus route on a map" className="object-[50%_60%]" half />
    </div>
  ),
  orrery: <Shot {...previews.orrery} className="object-[15%_50%]" />,
  sentinel: <Shot {...previews.sentinel} className="object-left-top" />,
  critter: <Shot {...previews.critter} />,
  forensi: <Shot image={forensi} alt="ForensiFace workstation running its demo, with a verified integrity check" className="object-left-top" />,
};

export function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="px-3 pt-24 md:px-10 md:pt-40">
      <h2 id="work-title" className="px-2 pb-6 text-2xl md:px-0 md:pb-10 md:text-3xl">Seven builds that show how I work</h2>
      <CardPile count={work.length}>
        {work.map(({ id, line, number, counts }, i) => {
          const { name, days, code } = projects.find((project) => project.id === id)!;
          return (
            <li key={id} className="card grid grid-rows-[minmax(0,1fr)_auto] overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] lg:grid-rows-[minmax(0,1fr)]" style={{ '--i': i } as React.CSSProperties}>
              <div className="min-h-0 lg:order-last lg:border-l-2 lg:border-line max-lg:border-b-2 max-lg:border-line">{pictures[id]}</div>
              <div className="flex flex-col px-4 pt-3 pb-1 lg:order-first lg:p-8">
                <h3 className="text-xl lg:text-2xl">{name}</h3>
                <p className="mt-1 lg:mt-3 lg:text-lg">{line}</p>
                <p className="mt-3 flex items-end gap-3 lg:mt-auto lg:block">
                  <span className="shrink-0 text-[min(5.5rem,13svh)] leading-[0.8] font-extrabold whitespace-nowrap [font-stretch:75%] lg:block lg:text-[9rem]">{number}</span>{' '}
                  <span className="text-soft lg:mt-5 lg:block">{counts}</span>
                </p>
                <ProjectThread days={days} className="mt-2 lg:mt-6 [@media(height<38rem)]:hidden" />
                {code ? (
                  <a href={code} target="_blank" rel="noopener" className="link inline-flex min-h-11 items-center self-start font-semibold">Read the code<span className="sr-only"> of {name}</span></a>
                ) : (
                  <p className="flex min-h-11 items-center text-soft">The code is private for now.</p>
                )}
              </div>
            </li>
          );
        })}
      </CardPile>
    </section>
  );
}

function Shot({ image, alt, className = '', half = false }: { image: StaticImageData; alt: string; className?: string; half?: boolean }) {
  return <Image src={image} alt={alt} className={`size-full object-cover ${className}`} sizes={half ? '(width >= 64rem) 33vw, 50vw' : '(width >= 64rem) 66vw, 100vw'} />;
}
