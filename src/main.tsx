import { render } from 'preact';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/screens.css';
import { TopBar } from './shell/TopBar';
import { GuidedStart } from './features/guided-start/GuidedStart';
import { Plan } from './features/plan/Plan';
import { DevGallery } from './features/dev/DevGallery';
import { route } from './state/router';
import { restorePlanFromUrl, startCatalog } from './state/store';

function App() {
  const r = route.value;
  return (
    <>
      <a class="skiplink" href="#main">
        Skip to content
      </a>
      <TopBar />
      <main id="main" class="main">
        {r === 'plan' ? <Plan /> : r === 'dev' ? <DevGallery /> : <GuidedStart />}
      </main>
    </>
  );
}

restorePlanFromUrl();
render(<App />, document.getElementById('app')!);

// The shell renders first; the catalog loads in the Worker without blocking it.
startCatalog();
