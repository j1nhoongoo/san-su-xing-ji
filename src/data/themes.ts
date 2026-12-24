import type { PersonId } from '../types';

/** 主题路线只串现有的导览故事节点，不新增史实条目。 */
export interface ThemeStop {
  /** STORY_ARCHIVE 中的故事 key */
  key: string;
  /** 本站关联地点：地图据此聚焦，不引入地名表之外的位置 */
  placeIds: string[];
  /** 地图上编号站点的落点 */
  anchorPlaceId: string;
}

export interface ThemeRoute {
  id: string;
  title: string;
  meta: string;
  intro: string;
  audience: PersonId | 'all';
  /** 按时间顺序排列的站点 */
  stops: ThemeStop[];
}

export const THEMES: ThemeRoute[] = [
  {
    id: 'chushu',
    title: '一门三苏：从眉山到京师',
    meta: '1056—1066 · 苏洵、苏轼、苏辙',
    intro: '父子三人出蜀应试，兄弟同登进士第；十年后，苏洵在京师病逝，归葬眉山。',
    audience: 'all',
    stops: [
      { key: 'capital', placeIds: ['meishan', 'kaifeng'], anchorPlaceId: 'kaifeng' },
      { key: 'river', placeIds: ['meishan', 'jiangling', 'kaifeng'], anchorPlaceId: 'jiangling' },
      { key: 'father', placeIds: ['kaifeng', 'meishan'], anchorPlaceId: 'meishan' },
    ],
  },
  {
    id: 'shi-journey',
    title: '行遍山河：苏轼的远行',
    meta: '1061—1101 · 苏轼',
    intro: '从凤翔初仕、徐州抗洪，到乌台诗案后贬黄州，再知杭州、远贬岭南，直到渡海北归。',
    audience: 'su-shi',
    stops: [
      { key: 'snow', placeIds: ['kaifeng', 'fengxiang'], anchorPlaceId: 'fengxiang' },
      { key: 'flood', placeIds: ['xuzhou'], anchorPlaceId: 'xuzhou' },
      { key: 'case', placeIds: ['huzhou', 'kaifeng', 'huangzhou', 'junzhou'], anchorPlaceId: 'huangzhou' },
      { key: 'lake', placeIds: ['hangzhou'], anchorPlaceId: 'hangzhou' },
      { key: 'parting', placeIds: ['huizhou', 'danzhou', 'xunzhou'], anchorPlaceId: 'danzhou' },
      { key: 'shiEnd', placeIds: ['danzhou', 'lianzhou', 'changzhou'], anchorPlaceId: 'changzhou' },
    ],
  },
  {
    id: 'brothers',
    title: '南北相望：兄弟的晚年',
    meta: '1089—1112 · 苏辙、苏轼',
    intro: '苏辙奉使契丹、入朝执政，兄弟却相继南贬；晚年一在常州、一在颍昌，最后同葬郏城。',
    audience: 'all',
    stops: [
      { key: 'north', placeIds: ['kaifeng'], anchorPlaceId: 'kaifeng' },
      { key: 'court', placeIds: ['kaifeng'], anchorPlaceId: 'kaifeng' },
      { key: 'parting', placeIds: ['huizhou', 'danzhou', 'xunzhou'], anchorPlaceId: 'danzhou' },
      { key: 'end', placeIds: ['changzhou', 'yingchang'], anchorPlaceId: 'yingchang' },
    ],
  },
];

export const THEME_MAP: Record<string, ThemeRoute> =
  Object.fromEntries(THEMES.map(theme => [theme.id, theme]));
