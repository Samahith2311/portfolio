import { HANDSHAKE, THREADS } from '../threads/shapes.ts';
import { commits } from '../threads/commits.ts';
import type { Tile } from '../threads/hanging.ts';

export { commits };

/** Seconds: the first commit leaves the stream, the last one leaves, and how long each takes to land. */
const FIRST = 0.25;
const LAST = 2.1;
const LANDING = 0.85;
/** The back of each commit follows the front by this much. */
const TRAIL = 0.07;
const END = LAST + LANDING + TRAIL;
/** Distance from the camera to the page, in CSS pixels. At this depth one unit is one pixel. */
const CAMERA = 1100;

type Box = readonly [number, number, number, number];

export interface StreamOptions {
  /** The canvas to cover, already drawn once. */
  over: HTMLCanvasElement;
  tiles: readonly Tile[];
  /** Two places with text that has to stay readable, each as left, top, right, bottom. */
  quiet: readonly [Box, Box];
  line: string;
  accent: string;
  /** Opacity the threads are drawn with once they have landed. */
  opacity: number;
  onLanded(count: number): void;
  onEnd(): void;
}

const vertexShader = /* glsl */ `#version 300 es
  in vec2 corner;
  in vec4 tile;
  in vec4 path;
  in float marked;
  in float fine;
  uniform float time;
  uniform float speed;
  uniform vec2 view;
  out vec2 at;
  out float shade;
  out float tint;

  float settle(float since) {
    float k = clamp(since / ${LANDING.toFixed(2)}, 0.0, 1.0);
    return k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
  }

  /* One unit is one pixel on the page, and less the farther back it is. The third part is the distance from the camera.
     Before its turn a commit rides its project's strand, as deep as it is far from landing. Then it slows and joins its thread. */
  vec3 place(float since, float y) {
    float z = since < 0.0 ? speed * since : 460.0 * (1.0 - exp(-speed * since / 460.0));
    vec3 ride = vec3(path.xy * view * path.z, z - 300.0);
    vec3 p = mix(ride, vec3(tile.x, y, 0.0), settle(since));
    float away = ${CAMERA.toFixed(1)} - p.z;
    return vec3(p.xy * ${CAMERA.toFixed(1)} / away, away);
  }

  void main() {
    /* One end leads and the other follows, so a commit always points the way it is going. */
    float since = time - path.w;
    vec3 a = place(since, tile.y);
    vec3 b = place(since - ${TRAIL.toFixed(2)}, tile.z);
    float k = settle(since - ${TRAIL.toFixed(2)});

    vec2 along = b.xy - a.xy;
    float size = length(along);
    along = size > 0.01 ? along / size : vec2(0.0, -1.0);
    float near = corner.y < 0.5 ? a.z : b.z;
    float width = mix(max(0.45, fine * ${CAMERA.toFixed(1)} / near), tile.w, k * k * k);
    vec2 p = mix(a.xy, b.xy, corner.y) + vec2(-along.y, along.x) * corner.x * width * 0.5;

    at = vec2(p.x + view.x * 0.5, view.y * 0.5 - p.y);
    shade = mix(mix(0.5, 1.0, smoothstep(${(CAMERA + 6000).toFixed(1)}, ${(CAMERA + 900).toFixed(1)}, near)) * smoothstep(0.0, 0.25, time), 1.0, k);
    tint = marked;
    gl_Position = vec4(p / (view * 0.5), 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `#version 300 es
  precision highp float;
  uniform vec3 line;
  uniform vec3 accent;
  uniform vec4 quiet[2];
  uniform float opacity;
  in vec2 at;
  in float shade;
  in float tint;
  out vec4 colour;

  float outside(vec4 box) {
    return smoothstep(4.0, 40.0, length(max(max(box.xy - at, at - box.zw), 0.0)));
  }

  void main() {
    float clear = outside(quiet[0]) * outside(quiet[1]);
    colour = vec4(mix(line, accent, tint), shade * clear * mix(opacity, 1.0, tint));
  }
`;

export interface Stream {
  /** Draws the moment this many seconds in, and says how many commits have landed. Nothing until the card is ready. */
  draw(time: number): number | null;
  /** True once the graphics card has failed to prepare. */
  failed(): boolean;
  destroy(): void;
}

/** How long the whole film is, in seconds. */
export const LENGTH = END;

/**
 * All my commits as 36 strands, one per project, with the oldest in front. Each
 * one lands as a piece of its thread. Whoever holds this decides what time it
 * is: the opening plays it, and the scroll section follows your scrolling.
 */
export function createStream({ over, tiles, quiet, line, accent, opacity }: Omit<StreamOptions, 'onLanded' | 'onEnd'>): Stream {
  const [width, height] = [over.clientWidth, over.clientHeight];
  const canvas = document.createElement('canvas');
  /* Software drawing would play in slow motion, so it counts as no graphics card. */
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  if (!gl) throw new Error('No graphics card');
  const ratio = Math.min(window.devicePixelRatio || 1, width < 760 ? 1.5 : 2);
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: `${width}px`, height: `${height}px`, pointerEvents: 'none' });
  canvas.setAttribute('aria-hidden', 'true');
  over.after(canvas);

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  const inputs = ['corner', 'tile', 'path', 'marked', 'fine'] as const;
  inputs.forEach((name, i) => gl.bindAttribLocation(program, i, name));
  gl.linkProgram(program);

  /* Farthest first, so nearer strands are drawn over the ones behind them. */
  const count = commits.length;
  const tile = new Float32Array(count * 4);
  const path = new Float32Array(count * 4);
  const marked = new Float32Array(count);
  const fine = new Float32Array(count);
  const landings = commits.map(({ when }) => FIRST + when * (LAST - FIRST));
  commits.forEach(({ thread, nth, of }, i) => {
    const slot = (count - 1 - i) * 4;
    const { x, top, bottom, width: w } = tiles[i];
    tile.set([x - width / 2, height / 2 - top, height / 2 - bottom, w], slot);
    /* Strands keep the left to right order of the threads, going round by turns above and below. */
    const across = ((thread + 0.5) / THREADS) * 2 - 1;
    const up = Math.sqrt(1 - across * across) * (thread % 2 ? 1 : -1);
    const spread = 0.38 + 0.18 * ((nth * 0.618034) % 1);
    path.set([across, up, spread, landings[i]], slot);
    marked[count - 1 - i] = Number(thread === HANDSHAKE);
    /* The more commits in a day, the finer each one, so a busy day looks like silk and not like a slab. */
    fine[count - 1 - i] = 2.6 / (1 + of / 28);
  });
  const values: Record<(typeof inputs)[number], [Float32Array, number]> = {
    corner: [new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), 2],
    tile: [tile, 4],
    path: [path, 4],
    marked: [marked, 1],
    fine: [fine, 1],
  };
  inputs.forEach((name, i) => {
    const [data, size] = values[name];
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(i, name === 'corner' ? 0 : 1);
  });

  let clock: WebGLUniformLocation | null = null;
  let broken = false;
  const prepare = () => {
    const at = (name: string) => gl.getUniformLocation(program, name);
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    gl.useProgram(program);
    gl.uniform1f(at('speed'), 3600);
    gl.uniform2f(at('view'), width, height);
    gl.uniform4fv(at('quiet'), quiet.flat());
    gl.uniform3fv(at('line'), rgb(line));
    gl.uniform3fv(at('accent'), rgb(accent));
    gl.uniform1f(at('opacity'), opacity);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    clock = at('time');
  };
  /* Let the graphics card prepare in the background where it can, so the page never freezes. */
  const background = gl.getExtension('KHR_parallel_shader_compile');
  const ready = () => {
    if (clock) return true;
    if (broken || (background && !gl.isContextLost() && !gl.getProgramParameter(program, background.COMPLETION_STATUS_KHR))) return false;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      broken = true;
      return false;
    }
    prepare();
    return true;
  };

  return {
    draw(time) {
      if (!ready()) return null;
      gl.uniform1f(clock, time);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      let landed = 0;
      while (landed < count && landings[landed] + LANDING * 0.8 <= time) landed++;
      return landed;
    },
    failed: () => broken,
    destroy() {
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/** The opening: the film played once, so the last frame is the same picture the hero goes on drawing. */
export function playStream({ onLanded, onEnd, ...options }: StreamOptions): () => void {
  const stream = createStream(options);
  let time = 0;
  let frame = 0;
  let last = 0;
  let began = 0;
  let finished = false;
  const stop = () => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    onEnd();
    stream.destroy();
  };
  const step = (now: number) => {
    const landed = stream.draw(time);
    if (stream.failed()) return stop();
    if (landed !== null) {
      /* A slow frame slows the film down a little, it never cuts it. */
      time += last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      began ||= now;
      onLanded(landed);
      if (time >= END || now - began > 5000) return stop();
    }
    frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return stop;
}
