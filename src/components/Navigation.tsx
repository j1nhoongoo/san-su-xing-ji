import { useCatalogue } from './WorkCatalogue';
import { useEffect, useRef, useState } from 'react';
import SealSu from './seal/SealSu';

export type PageKey = 'home' | 'map' | 'about';

interface NavItem {
  label: string;
  href: string;
  /** 与 about 页的子区块 id 对应时，用于高亮「更多」 */
  section?: string;
}

const MAIN_ITEMS: NavItem[] = [
  { label: '首页', href: '#/' },
  { label: '地图浏览', href: '#/map' },
];

const MORE_ITEMS: NavItem[] = [
  { label: '关于本项目', href: '#/about' },
  { label: '资料来源', href: '#/about/sources', section: 'sources' },
  { label: '鸣谢', href: '#/about/credits', section: 'credits' },
];

interface Props {
  current: PageKey;
  children?: React.ReactNode;
  /** 关于页当前滚动到的子区块，用于「更多」按钮的选中态 */
  section?: string;
}

/**
 * 全站顶部导航
 *
 * 三个页面共用同一条导航：首页与关于页为宣纸底、地图页压缩为细条。
 * 路由使用 hash（#/、#/map、#/about/xxx），不引入路由库。
 */
export default function Navigation({ current, section, children }: Props) {
  const catalogue = useCatalogue();
  const catalogueButton = <button type="button" className="topbar__link topbar__more-btn" aria-haspopup="dialog"
    aria-expanded={catalogue.open} onClick={()=>{setMenuOpen(false);setMoreOpen(false);catalogue.show()}}>
    诗文总目<span className="topbar__caret" aria-hidden="true">▾</span>
  </button>;
  const [moreOpen, setMoreOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!menuOpen && !moreOpen) return;
    const closeOutside = (e: Event) => {
      if (headerRef.current?.contains(e.target as Node)) return;
      setMenuOpen(false);
      setMoreOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    };
  }, [menuOpen, moreOpen]);

  /* 点击组件外时收起「更多」 */
  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!moreRef.current?.contains(event.target as Node)) setMoreOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [moreOpen]);

  /* Esc 收起下拉与移动端菜单 */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      headerRef.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
      setMoreOpen(false);
      setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const moreActive = current === 'about';
  const isCurrent = (item:NavItem) => moreActive && (item.section ? section === item.section : !['sources','credits'].includes(section ?? ''));

  const renderLink = (item: NavItem) => {
    const active =
      (current === 'home' && item.href === '#/') ||
      (current === 'map' && item.href === '#/map') ||
      (current === 'about' && item.href === '#/about' && !moreActive);
    return (
      <a
        key={item.href}
        className={`topbar__link${active ? ' is-active' : ''}`}
        href={item.href}
        aria-current={active ? 'page' : undefined}
        onClick={() => setMenuOpen(false)}
      >
        {item.label}
      </a>
    );
  };

  return (
    <header ref={headerRef} className={`topbar${current === 'map' ? ' topbar--compact' : ''}`}>
      <a onClick={() => setMenuOpen(false)} className="topbar__brand" href="#/" aria-label="三苏行迹 · 返回首页">
        <SealSu variant="bai" className="topbar__seal" />
        <span className="topbar__titles">
          <span className="topbar__name">三苏行迹</span>
          <span className="topbar__sub">一门三士，半生山河</span>
        </span>
      </a>

      {children && <div className="map-toolbar" aria-label="地图浏览工具" onClick={() => { setMenuOpen(false); setMoreOpen(false); }}>{children}</div>}
      <nav className="topbar__nav" aria-label="主导航">
        {MAIN_ITEMS.map(renderLink)}
        {catalogueButton}

        <div className="topbar__more" ref={moreRef}>
          <button
            type="button"
            className={`topbar__link topbar__more-btn${moreActive ? ' is-active' : ''}`}
            aria-expanded={moreOpen}
            aria-haspopup="true"
            onClick={() => setMoreOpen((open) => !open)}
          >
            更多
            <span className="topbar__caret" aria-hidden="true">
              ▾
            </span>
          </button>

          {moreOpen && (
            <ul className="topbar__more-list">
              {MORE_ITEMS.map((item) => (
                <li key={item.href}>
                  <a
                    className={isCurrent(item) ? 'is-active' : undefined}
                    aria-current={isCurrent(item) ? 'location' : undefined}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </nav>

      <button
        type="button"
        className={`topbar__menu-btn${menuOpen ? ' is-open' : ''}`}
        aria-label={menuOpen ? '收起菜单' : '打开菜单'}
        aria-expanded={menuOpen}
        aria-controls={current + "-site-menu"}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span aria-hidden="true" />
        <span aria-hidden="true" />
        <span aria-hidden="true" />
      </button>

      <div id={current + "-site-menu"} className="topbar__drawer" hidden={!menuOpen}>
        {MAIN_ITEMS.map(renderLink)}
        {catalogueButton}
        <p className="topbar__drawer-label">更多</p>
        {MORE_ITEMS.map((item) => (
          <a
            key={item.href}
            className={`topbar__link${isCurrent(item) ? ' is-active' : ''}`}
            aria-current={isCurrent(item) ? 'location' : undefined}
            href={item.href}
            onClick={() => setMenuOpen(false)}
          >
            {item.label}
          </a>
        ))}
      </div>
    </header>
  );
}
