import { PhoneTap } from '@/components/handshake/PhoneTap';
import { handshake } from '@/data/profile';
import { HANDSHAKE, THREADS } from '@/lib/threads/shapes';

/** The Handshake thread leaves the hero in its own slot, so this section hangs from the same place. */
const slot = `${(((HANDSHAKE + 0.5) / THREADS) * 100).toFixed(3)}%`;

export function Handshake() {
  return (
    <section id="handshake" aria-labelledby="handshake-title" className="page scroll-mt-0">
      <div className="relative md:grid md:min-h-[47rem] md:grid-cols-12 md:gap-x-6" style={{ '--slot': slot } as React.CSSProperties}>
        <PhoneTap />
        <div className="mt-12 md:col-span-5 md:col-start-8 md:mt-0 md:self-center">
          <h2 id="handshake-title" className="text-2xl md:text-3xl">One tap. Your whole profile.</h2>
          <p className="mt-6 max-w-[46ch] text-lg">
            That is Handshake NFC, the startup I founded: a custom NFC card that opens your profile when a phone touches it.
          </p>
          <p className="mt-4 max-w-[52ch] text-soft">
            The website has a 3D card showcase, a card customiser and a demo profile that shows what a tap opens. The card here is the site’s own design, with my name on it.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <a href={handshake.site} target="_blank" rel="noopener" className="button">Visit nfchandshake.in</a>
            <a href={handshake.demo} target="_blank" rel="noopener" className="link inline-flex min-h-11 items-center">See the demo profile</a>
          </div>
        </div>
      </div>
    </section>
  );
}
