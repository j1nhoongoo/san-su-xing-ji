import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { WORK_MAP } from '../data';
import type { Story } from '../data/stories';

/** 导览故事弹出后，无操作超过这个时长就自动继续播放；一旦有阅读操作即永久暂停。 */
const AUTO_CONTINUE_MS = 10000;


const references: Record<string,string> = {
  '苏辙《为兄轼下狱上书》':'https://www.shidianguji.com/book/SBCK206/chapter/SBCK206_1634',
  '苏轼《和子由渑池怀旧》':'https://www.classicalchineseliterature.org/article.php?article=和子由澠池懷舊&class=0&lang=cs&p=0',
  '苏洵《上欧阳内翰第一书》':'https://m.gushiwen.cn/shiwenv_5942d3beafb5.aspx',
  '《宋史》卷三三八·苏轼传':'https://zh.wikisource.org/zh-hans/宋史/卷338',
  '《宋史》卷三三九·苏辙传':'https://zh.wikisource.org/zh-hans/宋史/卷339',
  '《宋史》卷四四三·苏洵传':'https://zh.wikisource.org/zh-hans/宋史/卷443',
  '苏辙《亡兄子瞻端明墓志铭》':'https://zh.wikisource.org/zh-hans/亡兄子瞻端明墓誌銘',
  '《和苏辙一起出使辽国》':'https://m.thepaper.cn/newsDetail_forward_1380108',
};
interface Props {
  story: Story;
  chapter: number;
  total: number;
  automatic: boolean;
  onClose: () => void;
  onContinue: () => void;
  onContinuous: () => void;
}

export default function StoryDialog({story,chapter,total,automatic,onClose,onContinue,onContinuous}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [section, setSection] = useState('故事');
  const sections = story.works ? ['故事', '相关诗文', '史料与参考'] : ['故事','史料与参考'];
  const end = chapter === total;
  /** 只有导览自动弹出的非终章故事才会自动继续；从「导览故事」主动点开的不自动关闭。 */
  const autoRun = automatic && !end;
  const [autoLeft, setAutoLeft] = useState(Math.ceil(AUTO_CONTINUE_MS / 1000));
  const [autoPaused, setAutoPaused] = useState(false);
  const continueRef = useRef(onContinue);
  continueRef.current = onContinue;
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    if (!autoRun) return;
    const dialog = ref.current;
    if (!dialog) return;
    let lastActive = Date.now();
    let focused = document.hasFocus();
    let fired = false;
    let paused = false;
    setAutoLeft(Math.ceil(AUTO_CONTINUE_MS / 1000));
    setAutoPaused(false);
    /** 一旦开始阅读（滚动、切 Tab、选字、点正文、按键），就永久停掉自动继续，等读者自己点按钮。 */
    const pause = () => {
      if (paused || fired) return;
      paused = true;
      setAutoPaused(true);
    };
    const onFocus = () => { focused = true; lastActive = Date.now(); };
    const onBlur = () => { focused = false; };
    const onVisibility = () => { if (document.visibilityState === 'visible') lastActive = Date.now(); };
    const onScroll = () => pause();
    const onWheel = () => pause();
    const onTouchMove = () => pause();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === 'Tab') return;
      pause();
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      // 关闭/继续/后续连续播放三个按钮各自处理；其余点击（正文、空白、Tab、链接）都算阅读操作。
      if (target.closest('.story-close, footer button')) return;
      pause();
    };
    dialog.addEventListener('scroll', onScroll, { capture: true, passive: true });
    dialog.addEventListener('wheel', onWheel, { passive: true });
    dialog.addEventListener('touchmove', onTouchMove, { passive: true });
    dialog.addEventListener('keydown', onKeyDown);
    dialog.addEventListener('click', onClick);
    window.addEventListener('focus', onFocus);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    const timer = window.setInterval(() => {
      if (fired || paused) return;
      // 应用失焦或切到后台时不计时，回来重新给满 10 秒。
      if (!focused || document.visibilityState !== 'visible') {
        lastActive = Date.now();
        return;
      }
      const left = AUTO_CONTINUE_MS - (Date.now() - lastActive);
      if (left <= 0) {
        fired = true;
        window.clearInterval(timer);
        continueRef.current();
        return;
      }
      setAutoLeft(Math.ceil(left / 1000));
    }, 250);
    return () => {
      window.clearInterval(timer);
      dialog.removeEventListener('scroll', onScroll, true);
      dialog.removeEventListener('wheel', onWheel);
      dialog.removeEventListener('touchmove', onTouchMove);
      dialog.removeEventListener('keydown', onKeyDown);
      dialog.removeEventListener('click', onClick);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [autoRun]);
  return <dialog className="story" ref={ref} aria-labelledby="story-title"
    onCancel={e=>{e.preventDefault(); onClose();}}>
    <header>
      <div className="story-kicker">{end ? '终章' : '行迹导览'}　{chapter} / {total}</div>
      <button type="button" className="story-close" aria-label="关闭故事" onClick={onClose}>×</button>
      <h2 id="story-title">{story.title}</h2>
      <div className="story-date">{story.date} 年　·　{story.where}</div>
    </header>
    <nav className="story-sections" aria-label="故事内容">
      {sections.map(label => <button key={label} type="button" aria-pressed={section === label}
        onClick={()=>setSection(label)}>{label}</button>)}
    </nav>
    <div key={section} className="story-body" tabIndex={0} role="region" aria-label={section}>
      {section === '故事' && <>
        {story.paragraphs.map(p=><p key={p}>{p}</p>)}
        <aside><strong>余响</strong>{story.impact}</aside>
        {story.note && <small>{story.note}</small>}
      </>}
      {section === '相关诗文' && story.works?.map(id => {
        const work = WORK_MAP[id];
        return <div className="story-poem" key={id}>
          <b>{work.title} · 节选</b><p>{work.excerpt || work.text}</p>
        </div>;
      })}
      {section === '史料与参考' && <>
        <p>正文根据以下文献整理，“余响”为策展小结。</p>
        <ul>{story.sources.map(name=><li key={name}>{references[name]
          ? <a href={references[name]} target="_blank" rel="noreferrer">{name} ↗</a> : name}</li>)}</ul>
      </>}
    </div>
    <footer>
      {autoRun && <span className="story-auto" aria-hidden="true">{autoPaused ? '已暂停自动继续' : `${autoLeft} 秒后自动继续`}</span>}
      {automatic && !end && <button type="button" onClick={onContinuous}>后续连续播放</button>}
      <button type="button" className="story-next" onClick={automatic && !end ? onContinue : onClose}>
        {automatic && !end ? '继续行迹　→' : '返回地图'}
      </button>
    </footer>
  </dialog>;
}
