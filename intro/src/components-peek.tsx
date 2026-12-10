import { posterUrl } from './artwork';
import { useState, type CSSProperties } from 'react';
import { MoveHorizontal } from 'lucide-react';
import Carousel from './rams/components/motion-carousel';
import ColorPicker from './rams/components/motion-color-picker';
import DonutChart from './rams/components/motion-donut-chart';
import ElasticSlider from './rams/components/motion-elastic-slider';
import ImageCompare from './rams/components/motion-image-compare';
import ScrubInput from './rams/components/motion-scrub-input';
import { editionContent } from './edition-content';
import './components-peek.css';

const proof = posterUrl('brand-poster-05.svg');
const featuredPrints = [
  { src: posterUrl('brand-poster-01.svg'), name: 'The cities trade places' },
  { src: posterUrl('brand-poster-02.svg'), name: 'Golden ratio' },
  { src: posterUrl('earthday-tierraviva-04.svg'), name: 'Tierra viva' },
];
const paper = '#f5f1e8';
const inks = [
  { id: 'orange', color: '#ed4107' },
  { id: 'carbon', color: '#242424' },
  { id: 'blue', color: '#2424ce' },
];
const earthDayPrints = editionContent.posters.filter(({ src }) => src.includes('/earthday-')).length;
const printCollections = [
  { key: 'studio', label: 'Studio prints', value: editionContent.posters.length - earthDayPrints, color: 'var(--intro-cover)' },
  { key: 'earth-day', label: 'Earth Day', value: earthDayPrints, color: 'var(--carbon)' },
];
const trackingMarks = [
  { value: -9, label: 'Tight' },
  { value: 0, label: 'Normal' },
  { value: 9, label: 'Loose' },
];

function PrintsCarousel() {
  return <div className="peek-tile peek-tile--carousel">
    <h3>Carousel</h3>
    <Carousel label="Selected prints" slideSize="var(--rams-detail-preview-carousel-study-slide)"
      slideLabel={index => featuredPrints[index].name}>
      {featuredPrints.map(print => <figure className="peek-art peek-carousel-print" key={print.src}>
        <div className="peek-carousel-art">
          <img src={print.src} alt="" width={595} height={842} loading="lazy"/>
        </div>
        <figcaption>{print.name}</figcaption>
      </figure>)}
    </Carousel>
  </div>;
}

function InkDemo() {
  const [ink, setInk] = useState(inks[0].color);
  return <div className="peek-tile peek-tile--ink">
    <h3>Color Picker</h3>
    <div className="peek-art peek-ink" style={{ color: ink, backgroundColor: paper }} aria-hidden="true">
      <span>Aa</span>
    </div>
    <ColorPicker label="Ink" value={ink} onValueChange={setInk} background={paper} defaultSwatches={inks}/>
  </div>;
}

function ScreenAngleDemo() {
  const [angle, setAngle] = useState(24);
  return <div className="peek-tile peek-tile--screen">
    <h3>Scrub Input</h3>
    <div className="peek-art peek-screen" aria-hidden="true">
      <div className="peek-screen-disc">
        <span className="peek-screen-plate" style={{ rotate: `${angle}deg` }}/>
      </div>
    </div>
    <ScrubInput className="peek-angle-field"
      label={<span className="peek-angle-handle"><MoveHorizontal aria-hidden="true"/>Screen angle</span>}
      aria-label="Screen angle" unit="°" value={angle} onValueChange={setAngle}
      min={0} max={90} step={1} fineStep={0.1} coarseStep={5} precision={1}
      resetValue={24} pointerLock={false}/>
  </div>;
}

function TrackingDemo() {
  const [tracking, setTracking] = useState(-5);
  return <div className="peek-tile peek-tile--tracking">
    <h3>Elastic Slider</h3>
    <p className="peek-tracked-word" style={{ '--peek-tracking': `${tracking / 100}em` } as CSSProperties}>
      <span>form</span>
    </p>
    <ElasticSlider className="peek-tracking-control" label="Letter spacing" min={-9} max={9} step={1} largeStep={3}
      value={tracking} onValueChange={setTracking} marks={trackingMarks}
      format={value => `${(value / 100).toFixed(2)} em`}/>
  </div>;
}

export function ComponentsPeek() {
  return <section className="components-peek" id="components-sneak-peek" aria-labelledby="components-peek-title">
    <div className="wrap">
      <h2 id="components-peek-title">Components Sneak Peek</h2>
      <div className="peek-grid">
        <div className="peek-tile peek-tile--proof">
          <h3>Image Compare</h3>
          <ImageCompare className="peek-proof" aspectRatio="var(--peek-proof-ratio)" defaultPosition={43}
            label="Compare the monochrome and color poster"
            labels={['Monochrome', 'Color']}
            before={<img className="peek-monochrome" src={proof} alt="PabloZarate poster in monochrome" loading="lazy"/>}
            after={<img src={proof} alt="PabloZarate poster in its original colors" loading="lazy"/>}/>
        </div>
        <div className="peek-tile peek-tile--chart">
          <h3>Donut Chart</h3>
          <DonutChart className="peek-donut" label="Prints by collection" totalLabel="Prints"
            data={printCollections} size={184} thickness={20} legendAction="toggle"/>
        </div>
        <TrackingDemo/>
        <PrintsCarousel/>
        <InkDemo/>
        <ScreenAngleDemo/>
      </div>
    </div>
  </section>;
}
