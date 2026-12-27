import { Color, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, Mesh, PerspectiveCamera, Scene, ShaderMaterial, Vector2, Vector4, WebGLRenderer } from 'three';
import { HANDSHAKE, THREADS } from '../threads/shapes.ts';
import { commits } from '../threads/commits.ts';
import type { Tile } from '../threads/field.ts';

/** Seconds: the first commit leaves the stream, the last one leaves, and how long each takes to land. */
const FIRST = 0.25;
const LAST = 2.1;
const LANDING = 0.85;
/** The back of each commit follows the front by this much. */
const TRAIL = 0.07;
const END = LAST + LANDING + TRAIL;
/** Distance from the camera to the page, in CSS pixels. At this depth one unit is one pixel. */
const CAMERA = 1100;

export interface StreamOptions {
  /** The canvas to cover, already drawn once. */
  over: HTMLCanvasElement;
  tiles: readonly Tile[];
  /** Text that has to stay readable: left, top, right, bottom. */
  quiet: readonly [number, number, number, number];
  ink: string;
  accent: string;
  /** Opacity the threads are drawn with once they have landed. */
  opacity: number;
  onLanded(count: number): void;
  onEnd(): void;
}

const vertexShader = /* glsl */ `
  attribute vec2 corner;
  attribute vec4 tile;
  attribute vec4 path;
  attribute float marked;
  attribute float fine;
  uniform float time;
  uniform float speed;
  uniform vec2 view;
  varying vec2 at;
  varying float shade;
  varying float tint;

  float settle(float since) {
    float k = clamp(since / ${LANDING.toFixed(2)}, 0.0, 1.0);
    return k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
  }

  /* Before its turn a commit rides its project's strand, as deep as it is far from landing. Then it slows and joins its thread. */
  vec4 place(float since, float y) {
    float z = since < 0.0 ? speed * since : 460.0 * (1.0 - exp(-speed * since / 460.0));
    vec3 ride = vec3(path.xy * view * path.z, z - 300.0);
    return projectionMatrix * modelViewMatrix * vec4(mix(ride, vec3(tile.x, y, 0.0), settle(since)), 1.0);
  }

  void main() {
    /* One end leads and the other follows, so a commit always points the way it is going. */
    float since = time - path.w;
    vec4 a = place(since, tile.y);
    vec4 b = place(since - ${TRAIL.toFixed(2)}, tile.z);
    float k = settle(since - ${TRAIL.toFixed(2)});

    vec2 pa = a.xy / a.w * view * 0.5;
    vec2 pb = b.xy / b.w * view * 0.5;
    vec2 along = pb - pa;
    float size = length(along);
    along = size > 0.01 ? along / size : vec2(0.0, -1.0);
    float near = corner.y < 0.5 ? a.w : b.w;
    float width = mix(max(0.45, fine * ${CAMERA.toFixed(1)} / near), tile.w, k * k * k);
    vec2 p = mix(pa, pb, corner.y) + vec2(-along.y, along.x) * corner.x * width * 0.5;

    at = vec2(p.x + view.x * 0.5, view.y * 0.5 - p.y);
    shade = mix(mix(0.5, 1.0, smoothstep(${(CAMERA + 6000).toFixed(1)}, ${(CAMERA + 900).toFixed(1)}, near)) * smoothstep(0.0, 0.25, time), 1.0, k);
    tint = marked;
    gl_Position = vec4(p / (view * 0.5), 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 ink;
  uniform vec3 accent;
  uniform vec4 quiet;
  uniform float opacity;
  varying vec2 at;
  varying float shade;
  varying float tint;

  void main() {
    vec2 away = max(max(quiet.xy - at, at - quiet.zw), 0.0);
    float clear = smoothstep(4.0, 40.0, length(away));
    gl_FragColor = vec4(mix(ink, accent, tint), shade * clear * mix(opacity, 1.0, tint));
    #include <colorspace_fragment>
  }
`;

/**
 * The opening. All my commits come forward as 36 strands, one per project, with
 * the oldest in front. Each one lands as a piece of its thread, so the last
 * frame is the same picture the hero goes on drawing.
 */
export function playStream({ over, tiles, quiet, ink, accent, opacity, onLanded, onEnd }: StreamOptions): () => void {
  const [width, height] = [over.clientWidth, over.clientHeight];
  /* Asked for by hand, because three.js logs an error when there is none. Software drawing would play in slow motion. */
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  if (!context) throw new Error('No graphics card');
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 760 ? 1.5 : 2));
  renderer.setSize(width, height);
  Object.assign(renderer.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  renderer.domElement.setAttribute('aria-hidden', 'true');
  over.after(renderer.domElement);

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

  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('corner', new BufferAttribute(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), 2));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.setAttribute('tile', new InstancedBufferAttribute(tile, 4));
  geometry.setAttribute('path', new InstancedBufferAttribute(path, 4));
  geometry.setAttribute('marked', new InstancedBufferAttribute(marked, 1));
  geometry.setAttribute('fine', new InstancedBufferAttribute(fine, 1));
  geometry.instanceCount = count;
  const time = { value: 0 };
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: 2,
    uniforms: {
      time,
      speed: { value: 3600 },
      view: { value: new Vector2(width, height) },
      quiet: { value: new Vector4(...quiet) },
      ink: { value: new Color(ink) },
      accent: { value: new Color(accent) },
      opacity: { value: opacity },
    },
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new Scene();
  scene.add(mesh);
  const camera = new PerspectiveCamera((Math.atan(height / 2 / CAMERA) * 360) / Math.PI, width / height, 1, CAMERA + 9000);
  camera.position.z = CAMERA;

  let frame = 0;
  let last = 0;
  let began = 0;
  let landed = 0;
  let finished = false;
  const stop = () => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    onEnd();
    renderer.domElement.remove();
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  const step = (now: number) => {
    /* A slow frame slows the film down a little, it never cuts it. */
    time.value += last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    began ||= now;
    while (landed < count && landings[landed] + LANDING * 0.8 <= time.value) landed++;
    onLanded(landed);
    if (time.value >= END || now - began > 5000) return stop();
    renderer.render(scene, camera);
    frame = requestAnimationFrame(step);
  };
  /* Let the graphics card prepare in the background, so the page never freezes. */
  renderer.compileAsync(scene, camera).then(() => {
    if (!finished) frame = requestAnimationFrame(step);
  }, stop);
  return stop;
}
