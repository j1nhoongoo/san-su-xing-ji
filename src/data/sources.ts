import type { Source } from '../types';

/**
 * 史料来源
 *
 * 等级约定（见项目要求「史料系统」）：
 *  S 级：正史、原始文献、人物文集、同时代史料
 *  A 级：学术论文、大学出版社著作、历史地理研究
 *  B 级：博物馆、官方文化机构、地方志
 *  C 级：百科、普通网络资料（只能用于寻找线索，不得作为关键事实的唯一依据）
 *
 * 注意：本阶段多数条目的具体卷次 / 页码尚未逐一核对，
 * 因此 sourceIds 只建立「应当查哪本书」的追溯链路，尚不等同于已完成的引证。
 */
export const SOURCES: Source[] = [
  {"id": "src-chronicle", "title": "《百年足印：三苏生平大事时间轴》", "author": "四川省地方志工作办公室", "grade": "B", "kind": "年表", "note": "按相应年份查阅。苏洵葬月与欧阳修墓志有异。", "url": "https://m.thepaper.cn/newsDetail_forward_25884807"},
  {"id": "src-ouyang", "title": "《欧阳修集》卷三十五", "author": "欧阳修", "grade": "S", "kind": "墓志", "note": "《故霸州文安县主簿苏君墓志铭》载修礼、病卒、送丧归蜀与次年安葬。", "url": "https://zh.wikisource.org/zh-hans/歐陽修集/卷035"},
  {"id": "src-travel", "title": "《苏轼一生行踪与行走路线》", "author": "李常生", "grade": "B", "kind": "行踪研究", "note": "治平三年至熙宁二年条，抵乡时间仍需对勘。", "url": "https://www.thepaper.cn/newsDetail_forward_30872913"},
  {"id": "src-appeal", "title": "《为兄轼下狱上书》", "author": "苏辙", "grade": "S", "kind": "奏疏", "note": "苏辙自述请求以官爵赎兄。", "url": "https://zh.wikisource.org/zh-hans/為兄軾下獄上書"},
  {"id": "src-leizhou", "title": "《东坡先生在雷州》", "author": "广东政协网", "grade": "B", "kind": "地方文史", "note": "绍圣四年藤州相遇、同行至雷州及渡海。", "url": "https://www.gdszx.gov.cn/tj/lnws/content/post_34088.html"},
  {"id": "src-heyuan", "title": "《苏辙居龙川》", "author": "河源市地方志办公室", "grade": "B", "kind": "地方文史", "note": "元符元年自雷州抵龙川。", "url": "https://www.heyuan.gov.cn/bmjy/hysdfzbgs/tzgg/content/post_663174.html"},
  {"id": "src-henan", "title": "《苏适墓志》", "author": "河南博物院", "grade": "B", "kind": "藏品考释", "note": "郏县苏氏墓地与苏洵衣冠冢的区别。", "url": "https://www.chnmus.net/ch/collection/appraise/details.html?id=512153286171946136"},
  {"id": "src-xuchang", "title": "《以德报怨，是苏东坡留给后人最大的影响》", "author": "华西都市报", "grade": "C", "kind": "报道", "note": "颍昌卒地的旁证，仅作线索。", "url": "https://www.wccdaily.com.cn/wapepaper/html/20230302/191241.html"},
  {"id": "src-song-xun", "title": "《宋史》卷443·苏洵传", "author": "脱脱等", "grade": "S", "kind": "正史", "note": "列传记述生平先后，具体日期另参编年资料。", "url": "https://zh.wikisource.org/zh-hans/宋史/卷443"},
  {"id": "src-song-shi", "title": "《宋史》卷338·苏轼传", "author": "脱脱等", "grade": "S", "kind": "正史", "note": "列传记述生平先后，具体日期另参编年资料。", "url": "https://zh.wikisource.org/zh-hans/宋史/卷338"},
  {"id": "src-song-zhe", "title": "《宋史》卷339·苏辙传", "author": "脱脱等", "grade": "S", "kind": "正史", "note": "列传记述生平先后，具体日期另参编年资料。", "url": "https://zh.wikisource.org/zh-hans/宋史/卷339"},
  {
    id: 'src-songshi',
    title: '《宋史》',
    author: '脱脱 等（元）',
    era: '元至正五年（1345）成书',
    grade: 'S',
    kind: '正史',
    note: '苏洵、苏轼、苏辙三人均有列传（卷四四三、卷三三八、卷三三九），为基本生平骨架。需注意元人修史立场与叙事取舍。',
  },
  {
    id: 'src-xuzizhitongjian',
    title: '《续资治通鉴长编》',
    author: '李焘（宋）',
    era: '南宋',
    grade: 'S',
    kind: '编年史',
    note: '北宋编年史最详备者，可用于核定事件年份、任职与贬谪年月。',
  },
  {
    id: 'src-dongpo-quanji',
    title: '《苏轼诗集》《苏轼文集》',
    author: '苏轼（宋）',
    era: '北宋',
    grade: 'S',
    kind: '别集',
    note: '作品系年与自述是判断行迹、心境的第一手依据。',
  },
  {
    id: 'src-luanchengji',
    title: '《栾城集》',
    author: '苏辙（宋）',
    era: '北宋',
    grade: 'S',
    kind: '别集',
    note: '苏辙诗文别集，含大量行迹与政治自述。',
  },
  {
    id: 'src-jiaoyouji',
    title: '《嘉祐集》',
    author: '苏洵（宋）',
    era: '北宋',
    grade: 'S',
    kind: '别集',
    note: '苏洵文集，含《六国论》等政论及书信。',
  },
  {
    id: 'src-dongpo-zhiLin',
    title: '《东坡志林》《仇池笔记》',
    author: '苏轼（宋）',
    era: '北宋',
    grade: 'S',
    kind: '笔记',
    note: '自述性笔记，可用于补充细节，但需与编年史料互证。',
  },
  {
    id: 'src-wangshuizhao',
    title: '王水照《苏轼传》',
    author: '王水照、崔铭',
    era: '当代',
    grade: 'A',
    kind: '学术传记',
    note: '现代学术传记，用于行迹脉络与分期判断的交叉参照。',
  },
  {
    id: 'src-sansuci-museum',
    title: '眉山三苏祠博物馆 陈列与说明',
    era: '当代',
    grade: 'B',
    kind: '博物馆',
    note: '地方文化机构资料，可用于地名沿革与纪念地信息。',
  },
  {
    id: 'src-baike',
    title: '通用百科条目（地名沿革等）',
    era: '当代',
    grade: 'C',
    kind: '网络资料',
    note: '仅用于寻找线索与初步定位，不得作为关键历史事实的唯一依据。',
  },
];

export const SOURCE_MAP: Record<string, Source> = SOURCES.reduce<Record<string, Source>>(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {},
);