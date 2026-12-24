import WorkCatalogue, { CatalogueContext } from './components/WorkCatalogue';
import { useCallback, useEffect, useState } from 'react';
import App from './App';
import AboutPage from './pages/AboutPage';
import HomePage from './pages/HomePage';

type View = 'home' | 'map' | 'about';

interface Route {
  view: View;
  /** 关于页的子区块 id，如 #/about/sources */
  section?: string;
}

/**
 * 极简 hash 路由
 *
 * #/          首页
 * #/map       地图浏览
 * #/about     关于本项目
 * #/about/xx  关于页的指定区块
 *
 * 不引入第三方路由库；刷新后按 hash 直接落在对应页面，
 * 浏览器前进 / 后退由 hashchange 接管。
 */
function readRoute(): Route {
  const raw = window.location.hash.replace(/^#/, '').replace(/^\//, '').replace(/\/$/, '');
  if (!raw) return { view: 'home' };
  if (raw === 'map' || raw.startsWith('map/')) return { view: 'map' };
  if (raw === 'about') return { view: 'about' };
  if (raw.startsWith('about/')) {
    return { view: 'about', section: raw.split('/')[1] };
  }
  return { view: 'home' };
}

export default function Root() {
  const [catalogueOpen, showCatalogue] = useState(false);
  const [request, requestWork] = useState<{id:string} | null>(null);
  const [route, setRoute] = useState<Route>(readRoute);
  /* 地图一旦打开就保持挂载：返回首页后仍保留人物、年份与视角，切回时无需重建 */
  const [mapMounted, setMapMounted] = useState(route.view === 'map');

  useEffect(() => {
    const onChange = () => { showCatalogue(false); setRoute(readRoute()); };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  useEffect(() => {
    document.title = ({home:'三苏行迹 · 一门三士，半生山河', map:'地图浏览 · 三苏行迹', about:'关于本项目 · 三苏行迹'})[route.view];
    if (route.view === 'map') setMapMounted(true);
  }, [route.view]);

  const enterMap = useCallback(() => {
    window.location.hash = '#/map';
  }, []);

  return (
    <CatalogueContext.Provider value={{open:catalogueOpen, show:()=>showCatalogue(true)}}>
    <div className="app-shell">
      <WorkCatalogue open={catalogueOpen} close={()=>showCatalogue(false)} select={id=>{requestWork({id}); enterMap();}} />
      {mapMounted && (
        <div
          className={`view view--map${route.view === 'map' ? '' : ' is-hidden'}`}
          aria-hidden={route.view !== 'map'}
        >
          <App request={request} active={route.view === 'map'} />
        </div>
      )}

      {route.view === 'home' && (
        <div className="view view--page">
          <HomePage onEnter={enterMap} />
        </div>
      )}

      {route.view === 'about' && (
        <div className="view view--page">
          <AboutPage section={route.section} />
        </div>
      )}
    </div>
    </CatalogueContext.Provider>
  );
}
