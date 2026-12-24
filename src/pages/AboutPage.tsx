import { useEffect, useRef, useState } from 'react';
import Navigation from '../components/Navigation';
import { ABOUT_SOURCES } from '../data/about';
import { PEOPLE, PLACES, JOURNEY_SEGMENTS } from '../data';

interface Props {
  /** 从导航「更多」进入时定位到的子区块 id */
  section?: string;
}

const SECTIONS = [
  { id: 'origin', title: '项目缘起' },
  { id: 'project', title: '项目介绍' },
  { id: 'background', title: '历史背景' },
  { id: 'people', title: '人物介绍' },
  { id: 'map', title: '地图与技术' },
  { id: 'method', title: '研究方法' },
  { id: 'sources', title: '资料来源' },
  { id: 'credits', title: '鸣谢' },
];

/**
 * 关于本项目
 *
 * 独立页面，包含项目缘起、介绍、历史背景、人物、地图与技术、研究方法、
 * 资料来源与鸣谢。尚未核实的出版信息、卷次与授权一律标「待核实」，
 */
export default function AboutPage({ section }: Props) {
  const pageRef = useRef<HTMLDivElement>(null);
  const [visibleSection, setVisibleSection] = useState<string>();

  useEffect(() => {
    const toc = pageRef.current?.querySelector<HTMLElement>('.about__sections');
    const link = toc?.querySelector<HTMLElement>('a.is-active');
    if (!toc || !link || toc.scrollWidth <= toc.clientWidth) return;
    const x = link.getBoundingClientRect().left - toc.getBoundingClientRect().left;
    if (x < 0 || x + link.offsetWidth > toc.clientWidth) toc.scrollLeft += x - (toc.clientWidth - link.offsetWidth) / 2;
  }, [visibleSection]);

  const scrollToSection = (id: string) => {
    if (!SECTIONS.some(item => item.id === id)) return;
    const target = pageRef.current?.querySelector<HTMLElement>(`#${id}`);
    if (!target) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  useEffect(() => {
    if (!section) { pageRef.current?.scrollTo({top: 0}); return; }
    scrollToSection(section);
  }, [section]);

  // 路由只负责跳转，高亮由实际阅读位置决定，手动滚动不改写历史记录。
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const top = page.getBoundingClientRect().top;
      const tocHeight = page.querySelector('.about__toc')?.getBoundingClientRect().height ?? 0;
      const readingLine = top + tocHeight + 24;
      let current: string | undefined;
      for (const item of SECTIONS) {
        const element = page.querySelector<HTMLElement>(`#${item.id}`);
        if (element && element.getBoundingClientRect().top <= readingLine) current = item.id;
      }
      if (page.scrollTop > 0 && page.scrollHeight - page.clientHeight - page.scrollTop <= 2) {
        current = SECTIONS[SECTIONS.length - 1].id;
      }
      setVisibleSection(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    page.addEventListener('scroll', schedule, { passive: true });
    const observer = new ResizeObserver(schedule);
    observer.observe(page);
    const content = page.querySelector('main');
    if (content) observer.observe(content);
    update();
    return () => {
      page.removeEventListener('scroll', schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="page page--about" ref={pageRef} onClick={event => {
      // 同一锚点再次点击不会触发 hashchange，仍需重新定位。
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
      const href = link?.getAttribute('href');
      if (href !== window.location.hash) return;
      if (href === '#/about') { event.preventDefault(); pageRef.current?.scrollTo({top: 0}); return; }
      const id = SECTIONS.find(item => href === `#/about/${item.id}`)?.id;
      if (id) { event.preventDefault(); scrollToSection(id); }
    }}>
      <Navigation current="about" section={visibleSection} />

      <main className="about">
        <header className="about__hero">
          <p className="about__eyebrow">关于本项目</p>
          <h1 className="about__title">三苏行迹</h1>
          <p className="about__lead">
            一门三士，半生山河。以北宋历史地图为底，串联苏洵、苏轼、苏辙的生命轨迹，
            并把地点与行迹的资料来源、核验状态逐条列出；尚未核实的内容明确标注，不作定论。
          </p>
        </header>

        <nav className="about__toc" aria-label="页面目录">
          <a className="about__map-link" href="#/map">← 地图</a>
          <div className="about__sections">
          {SECTIONS.map((item) => (
            <a key={item.id} href={`#/about/${item.id}`} className={visibleSection === item.id ? 'is-active' : undefined} aria-current={visibleSection === item.id ? 'location' : undefined}>
              {item.title}
            </a>
          ))}
          </div>
        </nav>

        <section id="origin" className="about__section">
          <h2>项目缘起</h2>
          <div className="about__prose">
            <p>
              三苏生于北宋：苏洵（1009–1066）、苏轼（1037–1101）、苏辙（1039–1112）。
              父子三人同处一个时代，却走出了完全不同的行迹——眉山读书、汴京应举、凤翔签判、
              杭州与密州的地方官、乌台诗案后的黄州、以及一路向南的惠州、儋州与循州。
            </p>
            <p>
              文学史往往把这三人写成文章与政论的作者，其中一些作品还记录了沿途见闻和身处异地的感受。
              本项目因此选择「把文学史放回地图」：以行迹为线索，让读者在空间里重新读一遍三苏。
            </p>
          </div>
        </section>

        <section id="project" className="about__section">
          <h2>项目介绍</h2>
          <div className="about__prose">
            <p>
              项目由四个彼此独立、又在同一张图上交汇的部分构成：
            </p>
            <ul className="about__list">
              <li>
                <strong>行迹</strong>：把三人的移动整理成按年记录的行程段，并用时间轴推进、回放与逐段显隐。
              </li>
              <li>
                <strong>地点</strong>：选取与三苏有关的州府与贬所，说明其宋代归属、今地位置与相关作品。
              </li>
              <li>
                <strong>作品</strong>：区分创作地、描写地与行程关联地。地点收录某篇作品，不一定表示作者在当地写作。
              </li>
              <li>
                <strong>来源</strong>：每条史事标注文献等级与核验状态，未核实的内容不冒充定论。
              </li>
            </ul>
            <p>
              读图时可以先选一位人物，再从“重要事件”进入某一年。想从家乡或诗文中的地名出发，也可以用“找地点”搜古称或今名。
            </p>
          </div>
        </section>

        <section id="background" className="about__section">
          <h2>历史背景</h2>
          <div className="about__prose">
            <p>
              北宋（960–1127）以文官政治、科举取士与城市经济著称。三苏的活动集中在仁宗至徽宗之间，
              正好穿过庆历新政、熙宁变法、元祐更化与绍圣绍述几轮政局反复。苏轼、苏辙的多次贬谪，
              就是党争在地理上的直接投影。
            </p>
            <p>
              本项目底图的基准年为北宋政和元年（1111），是一张<strong>单年静态快照</strong>：
              它给出的是某一年的政区与州府位置，并不表示疆域随时间变化。三苏的活动跨 1009–1112，
              与基准年并不完全重合，因此图上的政区只能作空间参照，不能当作任何一年的实时疆域。
            </p>
            <p>
              同一时期，黄河河道与海岸线也与今日不同。底图与图例对此有明确说明，
              避免把现代海陆轮廓误读为宋代地理。
            </p>
          </div>
        </section>

        <section id="people" className="about__section">
          <h2>人物介绍</h2>
          <p className="about__note">人物简介为项目整理，具体经历与核验进度请参看地图中的人物和事件资料。</p>
          <div className="about__people">
            {PEOPLE.map((person) => (
              <article key={person.id} className="about__person">
                <p className="about__person-era">{person.birth.label} — {person.death.label}</p>
                <h3 className="about__person-name">
                  {person.name}
                  {person.courtesyName && <span>字{person.courtesyName}</span>}
                  {person.pseudonym && <span>号{person.pseudonym}</span>}
                </h3>
                <p className="about__person-tagline">{person.tagline}</p>
                <p className="about__person-intro">{person.introduction}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="map" className="about__section">
          <h2>地图与技术</h2>
          <div className="about__prose">
            <p>
              <strong>底图</strong>：中央研究院人社中心 GIS 专题中心「中華文明之時空基礎架構」的
              北宋历史地图图层 <code>ad1111</code>，基准年 1111，底本为谭其骧《中国历史地图集》第六册。
              主要区域使用本地底图，浏览外围区域可能需要联网加载。该图层公开发布时的授权范围尚未取得书面确认，
              列为「待核实」。
            </p>
            <p>
              <strong>坐标</strong>：{PLACES.length} 处地点使用现代 WGS84 经纬度，经 Web Mercator 投影换算到图上；
              它们是技术定位参考，不称为「宋代坐标」。其中儋州、循州、江陵取宋代治所点位，
              齐州取宋齐州城所在的今济南明府城，四处均以 CHGIS 记录或方志注记核对。
            </p>
            <p>
              <strong>行迹</strong>：{JOURNEY_SEGMENTS.length} 段行程为两点之间的示意曲线，不是考订出的实际道路。
              同一年内可以有多段行程。时间轴将这些节点按先后错开，节点间距不能用来推算路程或实际天数。
            </p>
            <p>
              <strong>技术</strong>：React 18 + TypeScript + Vite。底图为栅格瓦片，
              行迹和地点标记叠加在底图上。关闭“行迹地名”后，底图原有的地名仍会显示。
            </p>
          </div>
        </section>

        <section id="method" className="about__section">
          <h2>研究方法</h2>
          <ul className="about__list">
            <li>
              <strong>行迹整理</strong>：同年往返多地时分段记录。任命、启程和抵达可能发生在不同时间，阅读时请对照事件和到访记录。
            </li>
            <li>
              <strong>地点考证</strong>：以现代城区位置为起点，与 CHGIS 宋代地名记录比对。州府的标记只表示大致方位，不能用来判断具体宅院、遗址或会面地点。
            </li>
            <li>
              <strong>史料引用</strong>：S 指原始文献与正史，A 指学术研究，B 包括机构资料、地方文史与专题整理，C 仅作查考线索。
              资料等级说明出处类型，具体说法是否得到印证，请看对应的核验说明。
            </li>
            <li>
              <strong>地图呈现</strong>：不绘制未经可靠数据支持的历史边界；路线与箭头只表达方向与次序，
              不表达真实道路形状。
            </li>
            <li>
              <strong>如何看核验状态</strong>　“待核验”表示条目仍有细节需核对。打开“史料来源”查看具体依据。“文献支持”只针对写明的事实，“存在异说”表示不同文献记载不一。
            </li>
          </ul>
          <p className="about__note">时间轴按公元年份排列，宋历月日按原记载保留。人物年龄若标为虚岁，按传统历年计岁，不能直接用公元卒年减生年。</p>
        </section>

        <section id="sources" className="about__section">
          <h2>资料来源</h2>
          <p className="about__note">
            标「待核实」者，表示书目或使用范围已确认，但卷次、页码、出版信息或授权尚未逐条核对；
            标「已核实」者，仅指该条资料本身可查，不代表项目内所有相关史事均已核验。
          </p>

          {ABOUT_SOURCES.map((group) => (
            <div key={group.id} className="about__source-group">
              <h3>
                {group.title}
                {group.note && <span className="about__source-note">{group.note}</span>}
              </h3>
              <ul className="about__source-list">
                {group.items.map((item, index) => (
                  <li key={`${group.id}-${index}`} className="about__source">
                    <div className="about__source-head">
                      <span className="about__source-name">{item.name}</span>
                      <span className={`badge${item.status === 'pending' ? ' badge--pending' : ''}`}>
                        {item.status === 'pending' ? '待核实' : '已核实'}
                      </span>
                    </div>
                    <dl className="about__source-meta">
                      {item.author && (
                        <>
                          <dt>作者 / 机构</dt>
                          <dd>{item.author}</dd>
                        </>
                      )}
                      {item.meta && (
                        <>
                          <dt>出版 / 发布</dt>
                          <dd>{item.meta}</dd>
                        </>
                      )}
                      {item.citation && (
                        <>
                          <dt>卷次 / 位置</dt>
                          <dd>{item.citation}</dd>
                        </>
                      )}
                      <dt>使用范围</dt>
                      <dd>{item.usage}</dd>
                      {item.url && (
                        <>
                          <dt>链接</dt>
                          <dd>
                            <a href={item.url} target="_blank" rel="noreferrer noopener">
                              {item.url}
                            </a>
                          </dd>
                        </>
                      )}
                    </dl>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section id="credits" className="about__section">
          <h2>鸣谢</h2>
          <ul className="about__credits">
            <li><span>图片与素材来源</span><em>三苏头像由 AI 生成，仅作人物示意。底图出处见“地图与技术”。</em></li>
            <li><span>开源项目</span><em>React、TypeScript、Vite</em></li>
          </ul>
        </section>

        <footer className="about__foot">
          <span>三苏行迹 · 北宋历史地图数字展览</span>
          <a href="#/">返回首页</a>
        </footer>
      </main>
    </div>
  );
}
