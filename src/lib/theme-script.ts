export const THEME_KEY = 'theme';
export const OPENING_KEY = 'opening';

/**
 * Runs before first paint. It sets the theme, so the page never flashes the
 * wrong one, and decides whether this visit gets the opening: once per visit,
 * from the top of the page, and never with reduced motion. If the opening has
 * not started after four seconds the page stops waiting for it.
 * `data-typing` hides the intro line until it can be typed out, for two and a
 * half seconds at most.
 * `data-starting` holds back the sections below the hero, unless the visitor
 * came for one of them. Following a link to a section lets them all in at once,
 * so the browser scrolls to where it really is.
 */
export const themeScript = `(()=>{const e=document.documentElement;let t,o;try{t=localStorage.getItem('${THEME_KEY}');o=sessionStorage.getItem('${OPENING_KEY}')}catch{}e.dataset.theme=t==='dark'||t==='light'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';if(!location.hash){e.dataset.starting='';addEventListener('click',c=>{if(c.target.closest('a[href^="#"]'))delete e.dataset.starting},true)}if(!o&&!location.hash&&!matchMedia('(prefers-reduced-motion: reduce)').matches){e.dataset.opening='';if(window.CSS&&CSS.highlights){e.dataset.typing='';setTimeout(()=>{delete e.dataset.typing},2500)}setTimeout(()=>{if(e.dataset.opening==='')delete e.dataset.opening},4000)}})()`;
