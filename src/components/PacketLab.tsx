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
    const [i] = missing;
    const rest = packets.filter((_, j) => j !== i).map(([first]) => hex(first));
    return `Rebuilt from parity, with no resend. XOR the other five, byte by byte. For the first byte: ${rest.join(' ^ ')} = ${hex(packets[i][0])}`;
  }
  return `Too much is missing for one parity packet, so the receiver asked for packet ${missing.map((i) => i + 1).join(' and ')} again and the sender resent from its buffer.`;
}

/** Five packets of one frame and their parity packet. Lose one and watch it come back. */
export function PacketLab() {
  const [states, setStates] = useState<State[]>(() => packets.map(() => 'received'));
  const [note, setNote] = useState('Five packets of one frame and a parity packet. Press any of them to lose it.');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const toggle = (index: number) => {
    clearTimeout(timer.current);
    const next = states.map((state, i): State => (i === index ? (state === 'lost' ? 'received' : 'lost') : state === 'lost' ? 'lost' : 'received'));
    setStates(next);
    const lost = next.flatMap((state, i) => (state === 'lost' ? [i] : []));
    if (!lost.length) return setNote('All six arrived.');
    if (lost.every((i) => i === PARITY)) return setNote('Only the parity packet is gone, so nothing needs repair.');
    setNote('Lost. You have a moment to lose another one before the receiver reacts.');
    timer.current = setTimeout(() => {
      setStates(next.map((state, i) => (state === 'lost' && i !== PARITY ? 'rebuilt' : state)));
      setNote(repair(lost));
    }, REACTION_MS);
  };

  return (
    <div>
      <div role="group" aria-label="Five data packets and one parity packet. Press one to lose it." className="grid grid-cols-6 gap-1 md:gap-2">
        {packets.map((bytes, i) => {
          const state = states[i];
          return (
            <button
              key={i}
              type="button"
              onClick={() => toggle(i)}
              className={`flex min-h-52 flex-col justify-between border-2 border-ink p-2 text-left font-mono transition-colors duration-200 md:min-h-72 md:p-3 ${
                state === 'lost' ? 'border-dashed text-soft' : state === 'rebuilt' ? 'text-ink' : i === PARITY ? 'bg-soft text-paper' : 'bg-ink text-paper'
              }`}
            >
              <span className="font-sans text-sm font-semibold max-md:text-[0.75rem]">
                {i !== PARITY && <span className="sr-only">Packet </span>}
                {label(i)}
                <span className="sr-only">{i === PARITY ? ' packet, ' : ', '}{state}. </span>
              </span>
              <span className="text-lg leading-8 md:text-xl md:leading-10">
                {state === 'lost' ? <span className="font-sans text-sm">Lost</span> : bytes.map((byte, k) => <span key={k} className="block">{hex(byte)}</span>)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-4 min-h-20 max-w-[60ch] text-soft" aria-live="polite">{note}</p>
    </div>
  );
}
