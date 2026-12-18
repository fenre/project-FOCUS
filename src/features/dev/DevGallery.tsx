// /dev: every primitive in every state, for visual review against the mockup. No catalog data.

import { useState } from 'preact/hooks';
import { Icon, type IconName } from '../../ui/Icon';
import { Banner, Button, OptionCard, Pill, ProductTile, Segmented, Skeleton } from '../../ui/primitives';

const ICONS: IconName[] = [
  'target',
  'search',
  'help',
  'check',
  'arrowRight',
  'chevronLeft',
  'chevronDown',
  'lock',
  'copy',
  'external',
  'pulse',
  'shield',
  'audit',
  'sprout',
  'bars',
  'star',
  'retry',
];

export function DevGallery() {
  const [seg, setSeg] = useState('a');
  const [on, setOn] = useState(true);
  return (
    <div class="gallery">
      <h1>Primitives</h1>
      <p class="muted">Every primitive in every state. Compare with docs/design/SCREENS.md.</p>

      <section>
        <h2>Buttons</h2>
        <div class="gallery__row">
          <Button variant="primary" size="lg" iconAfter="arrowRight">
            Primary
          </Button>
          <Button variant="primary" size="lg" disabled>
            Disabled
          </Button>
          <Button variant="outlined">Outlined</Button>
          <Button variant="quiet" icon="copy">
            Quiet
          </Button>
          <Button variant="ghost" icon="chevronLeft">
            Ghost
          </Button>
          <Button variant="live">Live</Button>
        </div>
      </section>

      <section>
        <h2>Pills</h2>
        <div class="gallery__row">
          <Pill kind="critical">Critical</Pill>
          <Pill>Crawl</Pill>
          <Pill kind="plain">Matches Catch threats</Pill>
          <Pill kind="tag">Meraki</Pill>
        </div>
      </section>

      <section>
        <h2>Segmented</h2>
        <Segmented
          label="Demo"
          value={seg}
          onChange={setSeg}
          items={[
            { id: 'a', label: 'Networking', count: 2 },
            { id: 'b', label: 'Security' },
            { id: 'c', label: 'Compute' },
          ]}
        />
      </section>

      <section>
        <h2>Product tiles</h2>
        <div class="grid-tiles">
          <ProductTile
            name="Selected"
            sub="With a count"
            pressed={on}
            onToggle={() => setOn(!on)}
            count={131}
          />
          <ProductTile
            name="Not selected"
            sub="With a count"
            pressed={false}
            onToggle={() => {}}
            count={42}
          />
          <ProductTile name="Empty" sub="No catalog tag yet" pressed={false} onToggle={() => {}} count={0} />
          <ProductTile
            name="Loading"
            sub="Count pending"
            pressed={false}
            onToggle={() => {}}
            count={undefined}
          />
        </div>
      </section>

      <section>
        <h2>Option cards</h2>
        <div class="grid-options">
          <OptionCard icon="shield" name="Selected" sub="Pressed state" pressed onSelect={() => {}} />
          <OptionCard
            icon="pulse"
            name="Not selected"
            sub="Default state"
            pressed={false}
            onSelect={() => {}}
          />
        </div>
      </section>

      <section>
        <h2>Banners and skeleton</h2>
        <Banner
          tone="error"
          action={
            <Button variant="quiet" icon="retry">
              Retry
            </Button>
          }
        >
          Can't reach the FOCUS catalog right now.
        </Banner>
        <Banner>A warning banner.</Banner>
        <Skeleton width="60%" height={16} />
      </section>

      <section>
        <h2>Icons</h2>
        <div class="gallery__row">
          {ICONS.map((n) => (
            <span key={n} class="gallery__icon" title={n}>
              <Icon name={n} size={20} />
              <small>{n}</small>
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
