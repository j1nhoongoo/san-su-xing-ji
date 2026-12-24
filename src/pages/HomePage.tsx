import { useState } from 'react';
import HomeMist from '../components/HomeMist';
import Navigation from '../components/Navigation';
import ScrollEntrance from '../components/ScrollEntrance';
import { asset } from '../utils/asset';

interface Props {
  /** 展开动画结束后进入地图 */
  onEnter: () => void;
}

/**
 * 首页 · 未展开的卷轴
 *
 * 左侧欢迎文字，右侧一幅尚未展开的双轴卷。点击后纸面向两侧展开，
 * 动画完成后进入地图。若系统设置了「减少动态效果」，则点击后不经动画直接进入。
 */
export default function HomePage({ onEnter }: Props) {
  const [opening, setOpening] = useState(false);
  const [reducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  const handleOpen = () => {
    if (reducedMotion) {
      onEnter();
      return;
    }
    if (opening) return;
    setOpening(true);
  };

  return (
    <div className="page page--home">
      <div className={`home__canvas${opening ? ' is-opening' : ''}`}>
      {/* z0 底层：满出血浅绛山水，河脉自远山谷口蜿蜒至卷轴一带（河水已含于画中） */}
      <img className="home__bg" src={asset('/art/home/landscape-bg-v3.jpg')} alt="" aria-hidden="true" />
      <div className="home__grain" aria-hidden="true" />
      <div className="home__shade" aria-hidden="true" />
      <div className="home__mountain-mist" aria-hidden="true">
        <HomeMist className="home__mist-wisp--far" shape="ridge" />
        <HomeMist className="home__mist-wisp--high" shape="broken" />
        <HomeMist className="home__mist-wisp--valley" shape="curl" />
        <HomeMist className="home__mist-wisp--near" shape="slope" />
      </div>

      {/* 画幅右缘的竖排题识，取法手卷题跋，仅作装饰 */}
      <aside className="home__colophon" aria-hidden="true">
        <span className="home__colophon-text">山河行迹</span>
      </aside>

      <Navigation current="home" />

      <main className="home">
        <section className="home__copy">
          <p className="home__eyebrow">北宋 · 三苏 · 行迹</p>

          <h1 className="home__title">
            <span className="home__title-text">三苏行迹</span>
            <HomeMist className="home__mist-wisp--title" shape="title" />
            <span className="home__title-art" aria-hidden="true">
              <img src={asset('/art/title/sansu-reference-cutout-v1.png')} width="2172" height="724" alt="" />
            </span>
          </h1>
          <p className="home__subtitle">
            一门三士，半生山河
          </p>

          <p className="home__lead">循着山河，寻三苏足迹。</p>
          <p className="home__body">
            从眉山出发，沿着地图读苏洵、苏轼、苏辙父子三人的行迹与诗文。
          </p>

          <button type="button" className="btn btn--cinnabar home__cta" onClick={handleOpen} disabled={opening}>
            展开卷轴，进入行迹地图
            <span className="home__cta-arrow" aria-hidden="true">
              →
            </span>
          </button>

          {reducedMotion && (
            <p className="home__a11y">已遵循系统「减少动态效果」设置，点击后直接进入地图。</p>
          )}
        </section>

        <div className="home__stage">
          {/* z2 中间主体：半开手卷 */}
          <ScrollEntrance onOpen={handleOpen} opening={opening} onOpened={onEnter} />
        </div>
      </main>

      {/* 合卷时仅保留卷轴前的窄水光，展开时淡出。 */}
      <img className="home__mist--river" src={asset('/art/home/mist-over.jpg')} alt="" aria-hidden="true" />

      <footer className="page-foot">
        <span>三苏行迹 · 北宋历史地图数字展览</span>
        <span className="page-foot__mark">致敬历史 · 追寻古贤</span>
      </footer>
      </div>
      {opening && <button type="button" className="home-skip" onClick={onEnter}>跳过动画 →</button>}
    </div>
  );
}
