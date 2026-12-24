import { useEffect, useRef } from 'react';
import SealSu from './seal/SealSu';
import { asset } from '../utils/asset';

const UNROLL_MS = 3000;
const VERSE = ['人生到处知何似', '应似飞鸿踏雪泥', '泥上偶然留指爪', '鸿飞那复计东西'];
const CREDIT = '苏轼《和子由渑池怀旧》';
const FIRST_LINE_MS = UNROLL_MS + 200;
// 一列墨色落定再读下一列，换联多留一拍。
const COLUMN_OFFSETS = [0, 1480, 3200, 4680];
const INK_MS = 1050;
const STAGGER_MS = 65;
const LINE_MS = INK_MS + STAGGER_MS * (VERSE[0].length - 1);
const SIGNATURE_MS = FIRST_LINE_MS + COLUMN_OFFSETS[VERSE.length - 1] + LINE_MS + 180;
const SIGNATURE_FADE_MS = 720;
const HOLD_MS = 2200;
const FADE_MS = 620;
const FADE_AT_MS = SIGNATURE_MS + SIGNATURE_FADE_MS + HOLD_MS;
const OPEN_MS = FADE_AT_MS + FADE_MS;

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

/** 立轴：一张透明立轴图，右轴镜像；展开时只做横向位移。 */
function ScrollRod({ side }: { side: 'left' | 'right' }) {
  return (
    <div className={`scroll-entrance__rod scroll-entrance__rod--${side}`}>
      <img className="scroll-entrance__roller" src={asset('/art/home/scroll-roller-v1.png')} alt="" draggable={false} />
    </div>
  );
}

interface Props {
  /** 是否正在展开 */
  opening: boolean;
  onOpen: () => void;
  /** 展开动画结束（含淡出）后回调，用于进入地图 */
  onOpened: () => void;
}

/** 同一时间轴依次控制展卷、落墨、停留与淡出。 */
export default function ScrollEntrance({ opening, onOpened, onOpen }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 在展卷前就请求全部字形，避免分片字体在落款显现中途替换。
    if (document.fonts) {
      void Promise.allSettled([
        document.fonts.load('400 20px "LXGW WenKai"', CREDIT),
        document.fonts.load('400 40px "Ma Shan Zheng"', VERSE.join('')),
      ]);
    }
  }, []);

  useEffect(() => {
    if (!opening) return;
    const scroll = scrollRef.current;
    if (!scroll) return;
    const page = scroll.closest<HTMLElement>('.page--home');
    const river = page?.querySelector<HTMLElement>('.home__mist--river');
    const marks = Array.from(scroll.querySelectorAll('.scroll-entrance__verse-line')).flatMap(
      (column, index) => Array.from(column.querySelectorAll('span'), (element, row) => ({
        element,
        start: FIRST_LINE_MS + COLUMN_OFFSETS[index] + STAGGER_MS * row,
        duration: INK_MS,
      })),
    );
    const signature = scroll.querySelector<HTMLElement>('.scroll-entrance__signature');
    if (signature) {
      marks.push({ element: signature, start: SIGNATURE_MS, duration: SIGNATURE_FADE_MS });
    }
    let previous = performance.now();
    let elapsed = 0;
    let frame = 0;

    const advance = (now: number) => {
      // 切回标签页或遇到卡顿时，不跳过落墨过程和阅读时间。
      const before = elapsed;
      if (!document.hidden) elapsed += Math.max(0, Math.min(now - previous, 80));
      previous = now;
      if (before < UNROLL_MS) {
        const t = Math.min(elapsed / UNROLL_MS, 1);
        const progress = 1 - (1 - t) ** 3 * (1 + 3 * t);
        if (river) river.style.opacity = String(.7 * (1 - smooth(Math.min(progress / .15, 1))));
        scroll.style.setProperty('--scroll-progress', progress.toFixed(5));
      }
      for (const { element, start, duration } of marks) {
        if (elapsed < start || before >= start + duration) continue;
        element.style.opacity = String(smooth(Math.min((elapsed - start) / duration, 1)));
      }
      if (page && elapsed >= FADE_AT_MS) {
        page.style.opacity = String(1 - smooth(Math.min((elapsed - FADE_AT_MS) / FADE_MS, 1)));
      }
      if (elapsed >= OPEN_MS) onOpened();
      else frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [opening, onOpened]);

  return (
    <div
      ref={scrollRef}
      className={`scroll-entrance${opening ? ' is-opening' : ''}`}
    >
      <div className="scroll-entrance__glow" />

      <div className="scroll-entrance__frame">
        {!opening && <button className="scroll-open" type="button" onClick={onOpen} aria-label="展开卷轴进入地图" />}
        <ScrollRod side="left" />

        <div className="scroll-entrance__sheet">
          <div className="scroll-entrance__mount">
            <div className="scroll-entrance__paper">
              <span className="scroll-entrance__scene" aria-hidden="true" />
              <span className="scroll-entrance__grain" aria-hidden="true" />

              <div className="scroll-entrance__content" aria-hidden={!opening}>
                <div className="scroll-entrance__verse">
                  {VERSE.map(line => (
                    <p key={line} className="scroll-entrance__verse-line" aria-label={line}>
                      {Array.from(line, (character, row) => (
                        <span key={row} aria-hidden="true">{character}</span>
                      ))}
                    </p>
                  ))}
                </div>

                <div className="scroll-entrance__signature">
                  <p className="scroll-entrance__verse-source">{CREDIT}</p>
                  <SealSu variant="zhu" className="scroll-entrance__seal" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <ScrollRod side="right" />
      </div>
    </div>
  );
}
