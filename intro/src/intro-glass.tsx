import { useEffect, useRef, useState, type RefObject } from 'react';

const filterId = 'intro-nav-glass';
const displacementScale = 64;
const sceneRims = ['near-top', 'near-bottom'] as const;
const channels = [
  { name: 'red', strength: 1.07, matrix: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0' },
  { name: 'green', strength: 1, matrix: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0' },
  { name: 'blue', strength: 0.93, matrix: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0' },
];

type DisplacementMap = { width: number; height: number; href: string };

// Fit the inward bend measured at each edge of Intro's 60 px NavBar.
function rimBend(distance: number) {
  return 26 * Math.max(0, 1 - distance / 25) ** 3;
}

function axisDisplacement(size: number) {
  return Uint8ClampedArray.from({ length: size }, (_, index) => {
    const offset = rimBend(index + 0.5) - rimBend(size - index - 0.5);
    return 255 * (0.5 + offset / displacementScale);
  });
}

function createMap(width: number, height: number): DisplacementMap | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const image = context.createImageData(width, height);
  const horizontal = axisDisplacement(width);
  const vertical = axisDisplacement(height);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const index = (row * width + column) * 4;
      image.data[index] = horizontal[column];
      image.data[index + 1] = vertical[row];
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return { width, height, href: canvas.toDataURL() };
}

export function IntroGlass({ mastheadRef, sceneRef }: {
  mastheadRef: RefObject<HTMLElement | null>;
  sceneRef: RefObject<HTMLDivElement | null>;
}) {
  const [map, setMap] = useState<DisplacementMap | null>(null);
  const [usesScene, setUsesScene] = useState(false);
  const sampleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const masthead = mastheadRef.current;
    const chromium = /\b(?:Chrome|Chromium)\//.test(navigator.userAgent);
    if (!chromium) {
      setUsesScene(CSS.supports('mix-blend-mode', 'screen') &&
        CSS.supports('mask-image', 'linear-gradient(#000, transparent)'));
      return;
    }
    if (!masthead) return;

    const size = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);
      if (width > 0 && height > 0) setMap(createMap(width, height));
    });
    size.observe(masthead);
    return () => size.disconnect();
  }, [mastheadRef]);

  useEffect(() => {
    const sample = sampleRef.current;
    const scene = sceneRef.current;
    if (!usesScene || !sample || !scene) return;

    // Each channel samples only the sections behind the header and the blur kernel.
    const sections = Array.from(scene.querySelectorAll<HTMLElement>(':scope > main > *, :scope > footer'));
    const samples = sample.querySelectorAll('.intro-glass-scene');
    let geometry: { element: HTMLElement; start: number; end: number }[] = [];
    let active: typeof geometry = [];

    function syncScroll() {
      if (!sample) return;
      const scrollTop = Math.max(0, window.scrollY);
      sample.style.setProperty('--glass-offset', `${-scrollTop}px`);
      const next = geometry.filter(({ start, end }) =>
        end >= scrollTop - 64 && start <= scrollTop + sample.clientHeight + 64
      );
      if (next.length === active.length && next.every((section, index) => section === active[index])) return;
      samples.forEach(layer => layer.replaceChildren(...next.map(({ element, start }) => {
        const copy = element.cloneNode(true) as HTMLElement;
        copy.classList.add('intro-glass-section');
        copy.removeAttribute('id');
        copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
        copy.querySelectorAll('.intro-vhs-artifact').forEach(node => node.remove());
        copy.style.setProperty('--glass-section-start', `${start}px`);
        return copy;
      })));
      active = next;
    }

    const measure = () => {
      const scrollTop = window.scrollY;
      geometry = sections.map(element => {
        const rect = element.getBoundingClientRect();
        return { element, start: rect.top + scrollTop, end: rect.bottom + scrollTop };
      });
      syncScroll();
    };

    const size = new ResizeObserver(measure);
    sections.forEach(section => size.observe(section));
    size.observe(sample);
    window.addEventListener('scroll', syncScroll, { passive: true });
    measure();
    sample.dataset.ready = 'true';
    return () => {
      window.removeEventListener('scroll', syncScroll);
      size.disconnect();
      delete sample.dataset.ready;
      samples.forEach(layer => layer.replaceChildren());
    };
  }, [usesScene, sceneRef]);

  if (usesScene) return <div ref={sampleRef} className="intro-glass-sample" aria-hidden="true" inert>
    <div className="intro-glass-band">
      <div className="intro-glass-window"><div className="intro-glass-scene"/></div>
    </div>
    {sceneRims.map(rim => <div key={rim} className="intro-glass-band intro-glass-rim" data-rim={rim}>
      {channels.map(({ name, strength }) =>
        <div key={name} className="intro-glass-plate" data-channel={name}
          style={{ '--sample-shift': `calc(var(--rim-shift) * ${strength})` } as React.CSSProperties}>
          <div className="intro-glass-primary">
            <div className="intro-glass-window"><div className="intro-glass-scene"/></div>
          </div>
        </div>
      )}
    </div>)}
  </div>;

  if (!map) return null;
  return <svg className="intro-glass-filter" aria-hidden="true" width="0" height="0">
    <defs>
      <filter id={filterId} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse"
        x="0" y="0" width={map.width} height={map.height} colorInterpolationFilters="sRGB">
        <feImage href={map.href} width={map.width} height={map.height} preserveAspectRatio="none" result="profile"/>
        {channels.map(({ name, strength, matrix }) => <Channel
          key={name} name={name} scale={displacementScale * strength} matrix={matrix}
        />)}
        <feBlend in="red" in2="green" mode="screen" result="red-green"/>
        <feBlend in="red-green" in2="blue" mode="screen"/>
      </filter>
    </defs>
  </svg>;
}

function Channel({ name, scale, matrix }: { name: string; scale: number; matrix: string }) {
  const sample = `${name}-sample`;
  return <>
    <feDisplacementMap in="SourceGraphic" in2="profile" scale={scale} xChannelSelector="R" yChannelSelector="G" result={sample}/>
    <feColorMatrix in={sample} type="matrix" values={matrix} result={name}/>
  </>;
}
