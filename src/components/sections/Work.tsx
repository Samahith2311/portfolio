import Image from 'next/image';
import type { ReactNode } from 'react';
import busAdmin from '@/assets/projects/busadmin.jpg';
import busMap from '@/assets/projects/busmap.jpg';
import forensi from '@/assets/projects/forensi.jpg';
import zeroTrust from '@/assets/projects/zerotrust.jpg';
import { PacketLab } from '@/components/PacketLab';
import { ProjectThread } from '@/components/ProjectThread';
import { projects } from '@/data/projects';
import { countCommits, formatSpan } from '@/lib/history';

export function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="page later pt-24 [--tall:3300px] [--wide:3500px] md:pt-40">
      <h2 id="work-title" className="sr-only">Selected work</h2>
      <div className="space-y-24 md:space-y-40">
        <Piece id="zerotrust">
          <figure className="md:col-span-8">
            <Image src={zeroTrust} alt="Attack graph linking identities, sessions, policies and sensitive resources" className="w-full" sizes="(width >= 48rem) 66vw, 100vw" />
            <figcaption className="mt-3 text-sm text-soft">The attack graph, from identities through sessions and policies to the resources at risk.</figcaption>
          </figure>
          <div className="md:col-span-4">
            <p>
              Built with Team F40 in a 24-hour national-level hackathon, where it placed 2nd at HACKMITTEN 3.0. It joins Okta and AWS CloudTrail events into attack chains, scores each identity’s risk from 0 to 100, and binds sessions to client certificates.
            </p>
            <Tools id="zerotrust" />
          </div>
        </Piece>

        <Piece id="mirror">
          <div className="md:col-span-4">
            <p>
              Screen mirroring for Windows in C++17: capture the screen, encode H.264, send it over UDP and take mouse and touch input back. An Android phone can be the receiver.
            </p>
            <p className="mt-4">
              A lost packet is rebuilt from XOR parity or sent again. In my localhost tests that repaired every loss up to 5%, with 5 ms of added delay or less.
            </p>
            <Tools id="mirror" />
          </div>
          <div className="md:col-span-7 md:col-start-6">
            <PacketLab />
          </div>
        </Piece>

        <Piece id="bus">
          <figure className="md:order-1 md:col-span-7 md:col-start-6">
            <div className="grid grid-cols-2 gap-4 md:gap-6">
              <Image src={busMap} alt="Student view: the bus on a map, seven minutes from the stop" className="w-full max-w-[330px]" sizes="330px" />
              <Image src={busAdmin} alt="Admin view: editing the stops of a bus route on a map" className="mt-16 w-full max-w-[330px] md:mt-24" sizes="330px" />
            </div>
            <figcaption className="mt-3 text-sm text-soft">The student and admin screens, filled with made-up data.</figcaption>
          </figure>
          <div className="md:col-span-4">
            <p>
              A Flutter app with student, driver and admin roles. The driver’s phone reports the bus every 10 seconds, students see when it will reach their stop and get an alert when it is near, and it copes with going offline. In English and Kannada.
            </p>
            <Tools id="bus" />
          </div>
        </Piece>

        <Piece id="forensi">
          <p className="text-xl font-semibold md:col-span-9 md:text-2xl">
            Can several frames of damaged CCTV recover a face better than one upscaled frame?
          </p>
          <div className="md:col-span-5">
            <p>
              I fixed the tests before running them, ran the final one once on three people the system had not seen, and the main hypothesis failed. The report says so.
            </p>
            <p className="mt-4 text-soft">The damage is simulated, and outputs are watermarked.</p>
            <Tools id="forensi" />
          </div>
          <figure className="md:col-span-6 md:col-start-7">
            <Image src={forensi} alt="ForensiFace workstation running its demo, with a verified integrity check" className="w-full" sizes="(width >= 48rem) 50vw, 100vw" />
            <figcaption className="mt-3 text-sm text-soft">The local examiner’s workstation, with chain of custody.</figcaption>
          </figure>
        </Piece>
      </div>
    </section>
  );
}

const find = (id: string) => projects.find((project) => project.id === id)!;

/** Every project opens with its own thread, then takes whatever shape its story needs. */
function Piece({ id, children }: { id: string; children: ReactNode }) {
  const { name, commits, days } = find(id);
  return (
    <article>
      <h3 className="text-2xl md:text-3xl">{name}</h3>
      <div className="mt-4 grid items-center gap-x-6 md:grid-cols-[minmax(0,1fr)_auto]">
        <ProjectThread days={days} />
        <p className="text-sm text-soft">{countCommits(commits)}, {formatSpan(days[0][0], days[days.length - 1][0])}</p>
      </div>
      <div className="mt-8 grid gap-x-6 gap-y-8 md:mt-10 md:grid-cols-12">{children}</div>
    </article>
  );
}

function Tools({ id }: { id: string }) {
  const { tools, code } = find(id);
  return (
    <div className="mt-6">
      <p className="text-soft">{tools.join(', ')}</p>
      {code ? (
        <a href={code} target="_blank" rel="noopener" className="link mt-2 inline-flex min-h-11 items-center font-semibold">Read the code</a>
      ) : (
        <p className="mt-2 text-soft">The code is private for now.</p>
      )}
    </div>
  );
}
