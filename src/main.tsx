import React from 'react';
import ReactDOM from 'react-dom/client';
import Root from './Root';
import './styles/global.css';
import './styles/ink/tokens.css';
import './styles/ink/home.css';
import './styles/ink/map.css';
import './styles/ink/about.css';
import './styles/ink/fonts.css';
import './styles/ink/home-composition.css';
import './styles/ink/map-responsive.css';
import './styles/ink/map-refinement.css';
import './styles/ink/map-atmosphere.css';
import './styles/ink/seal-verse.css';
import './styles/ink/scroll-roller.css';

import './styles/ink/reader.css';
import './styles/ink/catalogue.css';
import './styles/ink/stories.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
);
