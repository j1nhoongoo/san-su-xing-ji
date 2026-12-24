import { EVENT_MAP, PERSON_MAP, PLACE_MAP, WORKS } from './index';
import type { Work, WorkType } from '../types';

export const genres: Record<WorkType, string> = {shi:'诗', ci:'词', wen:'文', fu:'赋', other:'其他'};
type Guide = {
  relation?: string;
  location?: string;
  note?: string;
  reading?: [string,string];
  events?: string[];
  noPin?: boolean;
};
// Editorial notes distinguish an itinerary from a composition site. No coordinates inferred from titles.
const guides: Record<string,Guide> = {
  'w-zhe-liuguolun': {note:'苏洵也写过同题文章。本篇按项目书目收入苏辙名下，具体写作年月与地点待考。'},
  'w-bianjianlun': {note:'作者归属有争议，目录沿用苏洵名下的传统归类。', reading:['华东师范大学 · 顾宏义谈《辨奸论》的作者之争','https://www.ecnu.edu.cn/info/1095/58545.htm']},
  'w-mianchi-huaijiu': {relation:'赴任地',note:'诗中追忆渑池旧事。地图标出此行的目的地凤翔，具体落笔地待考。', events:['ev-zhike']},
  'w-liuhoulun': {events:['ev-zhike']},
  'w-xincheng-daozhong': {relation:'任职地',location:'新城途中'},
  'w-shuidiaogetou': {note:'词序写明丙辰中秋，兼怀子由。子由是苏辙的字。'},
  'w-tixilinbi': {location:'庐山西林寺', noPin:true, reading:['中国古诗文精读 · 题西林壁','https://www.classicalchineseliterature.org/article.php?article=%E9%A1%8C%E8%A5%BF%E6%9E%97%E5%A3%81&class=0&lang=cs&p=0']},
  'w-shizhongshanji': {location:'湖口石钟山', noPin:true, reading:['高中语文教材 · 石钟山记及注释','https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/2de54e6d-1f82-4fdc-9f26-c94dfed9c5af.pkg/pdf.pdf#page=91']},
  'w-kuangzaiting-ji': {relation:'任职地',location:'黄州（所写）'},
  'w-wuchang-jiuqu': {relation:'任职地',location:'武昌（所写）'},
  'w-duhai': {relation:'北归行程',location:'琼州海峡',note:'诗写渡海。廉州是北归行程的关联地点，地图未标海上写作位置。'},
  'w-chibifu': {note:'赋中记述苏轼与客人泛舟黄州赤壁。此处标记黄州，不能据此认定三国赤壁之战的地点。',reading:['中国美术学院图书馆 · 前赤壁赋','https://libart.caa.edu.cn/docview/DisplayPicture.aspx?click=1&id=0300005723&verify=76484F70910D']},
};

export function workGuide(w: Work) {
  const extra = guides[w.id] ?? {};
  const date = w.date.label ?? '';
  const undated = date.includes('未定');
  const approximate = /约|暂系|异说|另有/.test(date);
  const year = undated || approximate ? null : w.date.year;
  const place = w.placeId && !extra.noPin ? PLACE_MAP[w.placeId] : undefined;
  const person = PERSON_MAP[w.authorId];
  const stage = person.lifeStages.find(s => s.id === w.lifeStageId);
  const links = new Set([...(extra.events ?? []), ...(stage?.id === 'shi-stage-huangzhou' ? ['ev-wutai','ev-huangzhou'] : []), w.eventId]);
  const events = Array.from(links).flatMap(id => id && EVENT_MAP[id] ? [EVENT_MAP[id]] : []).sort((a,b)=>a.date.year-b.date.year);
  const time = undated ? '待考' : date.startsWith('约') ? date.split('（')[0].replace('年间','') : (approximate ? '约' : '') + w.date.year;
  return {extra, place, person, stage, events, year, time, undated, approximate,
    location:extra.location ?? place?.name ?? '地点待考', relation:extra.relation ?? '关联地'};
}
export const catalogue = WORKS.map(work=>({work,...workGuide(work)}))
  .sort((a,b)=>Number(a.undated)-Number(b.undated) || a.work.date.year-b.work.date.year || (a.work.date.month??0)-(b.work.date.month??0));
