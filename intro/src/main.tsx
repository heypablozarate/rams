import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { createRoot } from 'react-dom/client';
import './rams/styles.css';
import SegmentedControl from './rams/components/motion-segmented-control';
import { motionTokens } from './rams/components/motion-tokens';
import { ComponentsPeek } from './components-peek';
import { editionContent } from './edition-content';
import { ElyxGlass } from './elyx-glass';
import { VhsPortrait } from './vhs-portrait';
import './edition.css';
import './elyx-opening.css';

const catalog = import.meta.env.BASE_URL === '/rams/intro/'
  ? '/rams/catalog'
  : 'https://lab.pablozarate.com/rams/catalog';
const repo = 'https://github.com/heypablozarate/rams';
const typefacePreference = 'rams-edition-typeface';
const scrollDirectionTolerance = 4;
const mastheadTiming = {
  '--mast-enter': `${motionTokens.duration.standard}s cubic-bezier(${motionTokens.ease.enter.join(', ')})`,
  '--mast-exit': `${motionTokens.duration.exit}s cubic-bezier(${motionTokens.ease.exit.join(', ')})`,
} as CSSProperties;
type Typeface = 'sans' | 'serif';
const typefaceOptions = [
  { value: 'sans', label: 'sans' },
  { value: 'serif', label: 'serif' },
];

function readTypeface(): Typeface {
  try {
    return localStorage.getItem(typefacePreference) === 'serif' ? 'serif' : 'sans';
  } catch {
    return 'sans';
  }
}

function prepareTypeface(value: string) {
  const serif = value === 'serif';
  const fonts = getComputedStyle(document.documentElement);
  const family = fonts.getPropertyValue(serif ? '--font-serif' : '--font-sans').split(',')[0].trim();
  return document.fonts.load(`${serif ? 400 : 600} 1rem ${family}`);
}

function warmTypeface(value: string) {
  void prepareTypeface(value).catch(() => undefined);
}

function RamsWord({ className }: { className?: string }) {
  return <strong className={className}><span className="elyx-ot-alternate">R</span>AMS</strong>;
}

function Masthead({ sceneRef, typeface, onTypefaceChange }: {
  sceneRef: RefObject<HTMLDivElement | null>;
  typeface: Typeface;
  onTypefaceChange: (value: string) => void;
}) {
  const [surface, setSurface] = useState<'cover' | 'ink' | 'paper'>('cover');
  const [scrollHidden, setScrollHidden] = useState(false);
  const mastheadRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = document.scrollingElement;
    if (!root) return;

    // Ignore elastic overscroll and accumulate small deltas from the last peak or trough.
    const position = () => Math.max(0, Math.min(window.scrollY, root.scrollHeight - root.clientHeight));
    let anchor = position();
    let hidden = false;
    const update = () => {
      const y = position();
      anchor = hidden ? Math.max(anchor, y) : Math.min(anchor, y);
      const nextHidden = y > 0 && (hidden
        ? anchor - y < scrollDirectionTolerance
        : y - anchor >= scrollDirectionTolerance);
      if (nextHidden === hidden) return;
      hidden = nextHidden;
      anchor = y;
      setScrollHidden(hidden);
    };

    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  useEffect(() => {
    const cover = sceneRef.current?.querySelector('#opening');
    const count = sceneRef.current?.querySelector('.edition-count-primary');
    const variants = sceneRef.current?.querySelector('.edition-count-secondary');
    const masthead = mastheadRef.current;
    if (!cover || !count || !variants || !masthead) return;

    let observer: IntersectionObserver | undefined;
    function observeSurface() {
      if (!cover || !count || !variants || !masthead) return;
      const midpoint = masthead.offsetHeight / 2;
      const update = () => {
        const coverBottom = cover.getBoundingClientRect().bottom;
        const ink = count.getBoundingClientRect();
        const orange = variants.getBoundingClientRect();
        if (ink.top <= midpoint && ink.bottom > midpoint) {
          setSurface('ink');
        } else {
          setSurface(coverBottom > midpoint || (orange.top <= midpoint && orange.bottom > midpoint) ? 'cover' : 'paper');
        }
      };
      update();
      observer?.disconnect();
      observer = new IntersectionObserver(update, {
        rootMargin: `-${midpoint}px 0px -${Math.max(0, window.innerHeight - midpoint - 1)}px`,
      });
      observer.observe(cover);
      observer.observe(count);
      observer.observe(variants);
    }

    const size = new ResizeObserver(observeSurface);
    size.observe(masthead);
    window.addEventListener('resize', observeSurface);
    observeSurface();
    return () => {
      size.disconnect();
      observer?.disconnect();
      window.removeEventListener('resize', observeSurface);
    };
  }, [sceneRef]);

  return <header ref={mastheadRef} id="masthead" className="elyx-masthead" data-surface={surface}
    data-scroll-hidden={scrollHidden} style={mastheadTiming}>
    <ElyxGlass mastheadRef={mastheadRef} sceneRef={sceneRef}/>
    <div className="elyx-mast-content">
      <a className="elyx-identity" href="#top">
        <RamsWord/>{' '}<span>by</span>{' '}<strong>PabloZarate<span className="elyx-trademark">™</span></strong>
      </a>
      <SegmentedControl className="elyx-typeface-picker" label="Typeface"
        options={typefaceOptions} value={typeface} onValueChange={onTypefaceChange} onOptionIntent={warmTypeface}/>
    </div>
  </header>;
}
function Opening() {
  return <div id="opening" className="elyx-opening">
    <section className="elyx-hero wrap" aria-labelledby="title">
      <h1 id="title">
        make<br/>
        beautiful <span className="elyx-ot-th">th</span>ings —{' '}<br className="elyx-desktop-break"/>
        make thin<span className="elyx-ot-no-kern">g</span>s to be{' '}<br className="elyx-desktop-break"/>
        used — <span className="elyx-hero-eliminate">eliminate</span>{' '}<br className="elyx-desktop-break"/>
        ever<span className="elyx-ot-alternate">y</span>thin<span className="elyx-ot-standard">g</span>{' '}
        <span className="elyx-ot-standard">t</span>hat <span className="elyx-ot-is">i</span>s{' '}<br className="elyx-desktop-break"/>
        <span className="elyx-last-line"><span className="elyx-ot-standard">u</span>nnecess<span className="elyx-ot-standard">ar</span><span className="elyx-ot-alternate">y</span>.</span>
      </h1>
      <div className="elyx-rail">
        <p>Introducing <RamsWord/>. The{' '}<br className="elyx-desktop-break"/>
          official Design Language{' '}<br className="elyx-desktop-break"/>
          of <strong>PabloZarate™</strong></p>
        <p>Built on the modernist{' '}<br className="elyx-desktop-break"/>
          ethos and influenced by{' '}<br className="elyx-desktop-break"/>
          Dieter Rams.</p>
      </div>
    </section>
  </div>;
}

const introductionNotes = [
  ['modern and classic', "RAMS' components were designed following the laws of UX and all the design foundations in order to become unapologetically simple."],
  ['based on real projects', "Pablo uses RAMS on all of his projects. It's so versatile that you can use it for landing pages, software, print and everything in between."],
  ['rules at its core', "Hierarchy, gestalt, judgement and taste. It's all included in the DNA of RAMS. You can still use it and miss the point, but that is up to you."],
  ['agentic first', 'RAMS comes with a set of tailored skills and workflows, based on experiences in the real world. Let your agent use it, customize it and own it.'],
] as const;

function Introduction() {
  return <section id="introduction" className="elyx-intro" aria-label="About Pablo Zárate and RAMS">
    <div className="wrap elyx-spread">
      <p className="elyx-prose">
        Pablo Zárate (a.k.a. <strong>PabloZarate<span className="elyx-rams">™</span></strong>) is a{' '}<br className="elyx-desktop-break"/>
        designer and author from Buenos Aires,{' '}<br className="elyx-desktop-break"/>
        Argentina. <RamsWord className="elyx-rams"/> is his design system. It is{' '}<br className="elyx-desktop-break"/>
        inspired by the modernist way of thinking{' '}<br className="elyx-desktop-break"/>
        and the International Design Style, better{' '}<br className="elyx-desktop-break"/>
        known as Swiss Style.
      </p>
      <div className="elyx-detail">
        <ol className="elyx-notes" role="list">
          {introductionNotes.map(([title, body], index) => <li key={title}>
            <span className="elyx-numeral" aria-hidden="true">{index + 1}</span><h2>{title}</h2><p>{body}</p>
          </li>)}
        </ol>
        <VhsPortrait/>
      </div>
      <div className="elyx-aside">
        <div className="elyx-aside-copy">
          <p>What's the difference between God and Pablo Zárate?</p>
          <p>God doesn't think he is Pablo Zárate.</p>
        </div>
      </div>
    </div>
  </section>;
}
function RamsOverview() {
  return <section id="component-count" aria-labelledby="overview-title">
    <h2 className="visually-hidden" id="overview-title">RAMS catalog and typography</h2>
    <dl className="edition-count">
      <div className="edition-count-primary">
        <dt>Component families</dt>
        <dd className="edition-count-value">{editionContent.componentFamilies}</dd>
      </div>
      <div className="edition-count-secondary">
        <dt>Variants</dt>
        <dd className="edition-count-value">{editionContent.variants}</dd>
      </div>
      <div className="edition-count-typography">
        <dt>Typography</dt>
        <dd className="edition-type-specimen">
          <span className="edition-type-glyphs" aria-hidden="true">Aa</span>
          <span className="edition-type-numerals" aria-hidden="true">0123456789</span>
          <span className="edition-type-caption">
            <span data-specimen-face="sans">Geist Sans</span>
            <span data-specimen-face="serif">Geist Serif</span>
          </span>
        </dd>
      </div>
    </dl>
  </section>;
}

function shuffle<T>(items: readonly T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const target = Math.floor(Math.random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

function arrangePosters() {
  // One two-by-two poster squares up with four smaller posters. The pair fills a row.
  const [mosaic] = shuffle([
    [[6, 2], [3, 1], [3, 1], [3, 1], [3, 1]],
    [[3, 1], [3, 1], [6, 2], [3, 1], [3, 1]],
  ]);
  const slots = shuffle([mosaic, [[6, 1], [6, 1]]]).flat();
  const mobileFeature = 2 * Math.floor(Math.random() * 4);

  return shuffle(editionContent.posters).map((poster, index) => ({
    ...poster,
    style: {
      '--poster-span': slots[index][0],
      '--poster-rows': slots[index][1],
      '--poster-mobile-span': index === mobileFeature ? 2 : 1,
    } as CSSProperties,
  }));
}

function Posters() {
  const [posters] = useState(arrangePosters);
  return <section id="poster" className="edition-posters" aria-labelledby="poster-title">
    <div className="wrap">
      <h2 id="poster-title">Prints Exhibit</h2>
      <ul className="edition-poster-grid" role="list">
        {posters.map(({ src, alt, width, height, style }) =>
          <li key={src} style={style}><a href={src}>
            <img src={src} alt={alt} width={Math.round(width)} height={Math.round(height)} loading="lazy"/>
          </a></li>
        )}
      </ul>
    </div>
  </section>;
}

function App() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [typeface, setTypeface] = useState(readTypeface);
  const typefaceRequest = useRef(0);

  async function selectTypeface(value: string) {
    if (value !== 'sans' && value !== 'serif') return;
    const request = ++typefaceRequest.current;
    if (value === typeface) return;
    await prepareTypeface(value).catch(() => undefined);
    if (request !== typefaceRequest.current) return;
    setTypeface(value);
    try {
      localStorage.setItem(typefacePreference, value);
    } catch {
      // The selection remains active in this document when storage is unavailable.
    }
  }

  return <div id="top" data-typeface={typeface}>
    <a href="#main-content" className="skip">Skip to content</a>
    <Masthead sceneRef={sceneRef} typeface={typeface} onTypefaceChange={selectTypeface}/>
    <div ref={sceneRef} className="edition-scene">
      <main id="main-content" tabIndex={-1}>
        <Opening/>
        <ComponentsPeek/>
        <Posters/>
        <RamsOverview/>
        <Introduction/>
      </main>
      <footer className="edition-links" aria-label="RAMS resources">
        <div className="wrap">
          <a href={catalog}>Component catalog</a>
          <a href={repo}>GitHub repository</a>
        </div>
      </footer>
    </div>
  </div>;
}

createRoot(document.getElementById('root')!).render(<App/>);
