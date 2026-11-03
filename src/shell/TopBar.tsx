import { catalog } from '../state/store';
import { href, navigate, route } from '../state/router';
import { Icon } from '../ui/Icon';

export function TopBar() {
  const r = route.value;
  const c = catalog.value;
  const go = (e: MouseEvent, to: 'start' | 'plan') => {
    e.preventDefault();
    navigate(to);
  };
  return (
    <header class="topbar">
      <div class="topbar__left">
        <a href={href('start')} class="brand" onClick={(e) => go(e, 'start')} aria-label="Project FOCUS home">
          <span class="brand__mark">
            <Icon name="target" size={22} />
          </span>
          <span class="brand__name">
            Project <b>FOCUS</b>
          </span>
        </a>
        <span class="topbar__divider" aria-hidden="true" />
        <nav class="topbar__nav" aria-label="Main">
          <a
            href={href('start')}
            class="navchip"
            aria-current={r === 'start' ? 'page' : undefined}
            onClick={(e) => go(e, 'start')}
          >
            Guided start
          </a>
          <span class="navchip navchip--soon" aria-disabled="true" title="Coming in a later iteration">
            My plan
          </span>
          <span class="navchip navchip--soon" aria-disabled="true" title="Coming in a later iteration">
            Catalog
          </span>
        </nav>
      </div>
      <div class="topbar__right">
        <div class="searchpill" aria-hidden="true" title="Search arrives in a later iteration">
          <Icon name="search" size={16} />
          <span>Search use cases</span>
          <kbd>/</kbd>
        </div>
        <span
          class={`versionchip versionchip--${c.status}`}
          title={c.generatedAt ? `Catalog generated ${c.generatedAt}` : undefined}
        >
          <span class="versionchip__dot" aria-hidden="true" />
          {c.version ? `Catalog ${c.version}` : c.status === 'error' ? 'Catalog offline' : 'Connecting…'}
        </span>
        <button type="button" class="iconbtn" aria-label="Help (coming soon)" disabled>
          <Icon name="help" size={20} strokeWidth={1.8} />
        </button>
      </div>
    </header>
  );
}
