/**
 * Types a paragraph out, once per visit, while the opening plays. The words are
 * on the page from the start, for search engines and screen readers. A highlight
 * hides the part that is not typed yet, so no markup changes and nothing moves.
 */
const PER_LETTER_MS = 23;
const WAITING = 'untyped';

export function typeOut(paragraph: HTMLElement): () => void {
  const root = document.documentElement;
  if (root.dataset.typing === undefined || !CSS.highlights) return () => {};
  const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  const length = texts.reduce((sum, { data }) => sum + data.length, 0);
  const rest = new Range();
  rest.selectNodeContents(paragraph);
  CSS.highlights.set(WAITING, new Highlight(rest));
  const link = paragraph.querySelector('a');
  link?.setAttribute('data-untyped', '');
  delete root.dataset.typing;

  let frame = 0;
  let began = 0;
  const skips = ['wheel', 'touchmove', 'pointerdown', 'keydown'] as const;
  const finish = () => {
    cancelAnimationFrame(frame);
    CSS.highlights.delete(WAITING);
    link?.removeAttribute('data-untyped');
    for (const type of skips) removeEventListener(type, finish);
  };
  const step = (now: number) => {
    began ||= now;
    let typed = Math.floor((now - began) / PER_LETTER_MS);
    if (typed >= length) return finish();
    for (const text of texts) {
      if (typed < text.data.length) {
        rest.setStart(text, typed);
        if (link && link.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING && !link.contains(text)) link.removeAttribute('data-untyped');
        break;
      }
      typed -= text.data.length;
    }
    frame = requestAnimationFrame(step);
  };
  for (const type of skips) addEventListener(type, finish, { passive: true });
  frame = requestAnimationFrame(step);
  return finish;
}
