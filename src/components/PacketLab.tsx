'use client';

import { useEffect, useRef, useState } from 'react';

const data = [
  [0x4d, 0x1f, 0xa2],
  [0x09, 0xc3, 0x5e],
  [0xb7, 0x62, 0x18],
  [0x3a, 0x8d, 0xf4],
  [0xe1, 0x27, 0x6b],
];
const parity = data.reduce((a, b) => a.map((byte, i) => byte ^ b[i]));
const packets = [...data, parity];
const PARITY = packets.length - 1;
const REACTION_MS = 1500;

const hex = (byte: number) => byte.toString(16).toUpperCase().padStart(2, '0');
const label = (i: number) => (i === PARITY ? 'Parity' : `${i + 1}`);

type State = 'received' | 'lost' | 'rebuilt';

/** Work out what the receiver can do about the lost packets, and say how it did it. */
function repair(lost: number[]) {
  const missing = lost.filter((i) => i !== PARITY);
  if (lost.length === 1) {
    return `Packet ${missing[0] + 1} rebuilt from the other five. Nothing was sent again.`;
  }
  return `Too much for one parity packet, so packet ${missing.map((i) => i + 1).join(' and ')} came again.`;
}

/** Five packets of one frame and their parity packet. Lose one and watch it come back. Fills the space it is given. */
export function PacketLab() {
  const [states, setStates] = useState<State[]>(() => packets.map(() => 'received'));
  const [note, setNote] = useState('Tap a packet to lose it.');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const toggle = (index: number) => {
    clearTimeout(timer.current);
    const next = states.map((state, i): State => (i === index ? (state === 'lost' ? 'received' : 'lost') : state === 'lost' ? 'lost' : 'received'));
    setStates(next);
    const lost = next.flatMap((state, i) => (state === 'lost' ? [i] : []));
    if (!lost.length) return setNote('All six arrived.');
    if (lost.every((i) => i === PARITY)) return setNote('Only parity is gone, so nothing needs repair.');
    setNote('Lost. Quick, lose another one.');
    timer.current = setTimeout(() => {
      setStates(next.map((state, i) => (state === 'lost' && i !== PARITY ? 'rebuilt' : state)));
      setNote(repair(lost));
    }, REACTION_MS);
  };

  return (
    <div className="flex h-full flex-col">
      <div role="group" aria-label="Five data packets and one parity packet. Press one to lose it." className="grid min-h-0 flex-1 grid-cols-6 gap-1 md:gap-2">
        {packets.map((bytes, i) => {
          const state = states[i];
          return (
            <button
              key={i}
              type="button"
              onClick={() => toggle(i)}
              className={`flex min-h-0 touch-manipulation flex-col justify-between overflow-hidden border-2 p-1.5 text-left font-mono transition-colors duration-200 md:p-3 ${
                state === 'lost' ? 'border-dashed border-line text-soft' : state === 'rebuilt' ? 'border-line text-ink' : i === PARITY ? 'border-soft bg-soft text-paper' : 'border-ink bg-ink text-paper dark:border-line dark:bg-line'
              }`}
            >
              <span className="font-sans text-base font-semibold max-md:[font-stretch:75%]">
                {i !== PARITY && <span className="sr-only">Packet </span>}
                {label(i)}
                <span className="sr-only">{i === PARITY ? ' packet, ' : ', '}{state}. </span>
              </span>
              <span className="text-lg leading-7 md:text-xl md:leading-10 [@media(height<38rem)]:text-base [@media(height<38rem)]:leading-5">
                {state === 'lost' ? <span className="font-sans text-base">Lost</span> : bytes.map((byte, k) => <span key={k} className="block">{hex(byte)}</span>)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 min-h-13 text-soft" aria-live="polite">{note}</p>
    </div>
  );
}
