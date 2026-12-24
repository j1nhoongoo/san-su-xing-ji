/**
 * 「关于本项目」页面的资料来源清单 —— 数据与页面分离
 *
 * 只收录本项目实际使用、或实际查阅过的资料。凡未能核实的出版信息、
 * 卷次页码、授权状态，一律标 pending（待核实），不得写成定论。
 */

export type SourceStatus = 'verified' | 'pending';

export interface AboutSourceItem {
  /** 资料名称 */
  name: string;
  /** 作者或机构 */
  author?: string;
  /** 出版信息 / 发布时间 */
  meta?: string;
  /** 卷、篇、页等具体位置 */
  citation?: string;
  /** 正式访问链接或原始资料地址 */
  url?: string;
  /** 在本项目中的使用范围 */
  usage: string;
  status: SourceStatus;
}

export interface AboutSourceGroup {
  id: string;
  title: string;
  /** 分类说明，可为空 */
  note?: string;
  items: AboutSourceItem[];
}

export const ABOUT_SOURCES: AboutSourceGroup[] = [
  {
    id: 'classics',
    title: '历史文献',
    note: '这些书可用于查考人物生平、任职与贬谪时间，以及作品写作年代。部分条目暂时只列出参考书目，具体卷页仍待核对。',
    items: [
      {
        name: '《宋史》',
        author: '脱脱 等（元）',
        meta: '元至正五年（1345）成书',
        citation: '苏洵传卷四四三、苏轼传卷三三八、苏辙传卷三三九',
        usage: '三人基本生平骨架',
        status: 'pending',
      },
      {
        name: '《续资治通鉴长编》',
        author: '李焘（宋）',
        meta: '南宋',
        citation: '卷次与条目待核实',
        usage: '核定事件年份、任职与贬谪年月',
        status: 'pending',
      },
      {
        name: '《苏轼诗集》《苏轼文集》',
        author: '苏轼（宋）',
        meta: '版本与点校者待核实',
        usage: '作品系年与自述，判断行迹与心境',
        status: 'pending',
      },
      {
        name: '《栾城集》',
        author: '苏辙（宋）',
        meta: '版本待核实',
        usage: '苏辙诗文与行迹自述',
        status: 'pending',
      },
      {
        name: '《嘉祐集》',
        author: '苏洵（宋）',
        meta: '版本待核实',
        usage: '苏洵政论与书信',
        status: 'pending',
      },
      {
        name: '《东坡志林》《仇池笔记》',
        author: '苏轼（宋）',
        meta: '版本待核实',
        usage: '补充自述性细节，须与编年史料互证',
        status: 'pending',
      },
    ],
  },
  {
    id: 'chronology',
    title: '人物年谱',
    note: '本项目尚未系统引用任何年谱。年表目前依据正史列传、编年史与文集自述交叉排定，年谱条目待核实后补入。',
    items: [
      {
        name: '（待补充）',
        citation: '版本、编者、出版信息均待核实',
        usage: '用于逐年的行迹与作品编年核对',
        status: 'pending',
      },
    ],
  },
  {
    id: 'academic',
    title: '学术著作',
    items: [
      {
        name: '《苏轼传》',
        author: '王水照、崔铭',
        meta: '出版社与出版年份待核实',
        usage: '行迹脉络与人生分期判断的交叉参照',
        status: 'pending',
      },
    ],
  },
  {
    id: 'maps',
    title: '历史地图',
    note: '谭其骧《中国历史地图集》第六册的数字化成果为中研院 CCTS 底图的底本。项目不引入来源不明的图片，底图使用公开 WMTS 瓦片并作离线缓存；授权范围尚待书面确认。',
    items: [
      {
        name: '《中国历史地图集》第六册（宋、辽、金时期）',
        author: '谭其骧 主编',
        meta: '中国地图出版社，1982；ISBN 750310385X',
        citation: '辽北宋图组基准年：北宋政和元年（1111）',
        usage: '确定年代基准与州府建置参照，未使用其图像素材',
        status: 'verified',
      },
      {
        name: '中央研究院 GIS 专题中心「中華文明之時空基礎架構」北宋歷史地圖 ad1111',
        author: '中央研究院人文社会科学研究中心',
        meta: 'WMTS 图层，基准年 1111',
        url: 'https://gis.sinica.edu.tw/ccts/wmts',
        usage: '地图所用的北宋底图，公开发布授权范围待确认',
        status: 'pending',
      },
      {
        name: 'CHGIS TGAZ 历史地名库',
        author: '复旦大学历史地理研究中心',
        meta: '授权 CC BY-NC 4.0（仅限非商业使用）',
        url: 'http://tgaz.fudan.edu.cn/tgaz',
        usage: '地名沿革与宋代治所坐标核验（儋州、循州、齐州、江陵四处）',
        status: 'verified',
      },
      {
        name: 'China Biographical Database（CBDB）',
        author: '哈佛大学',
        meta: '学术用途',
        url: 'https://cbdb.fas.harvard.edu/cbdbapi/person.php',
        usage: '仅用于交叉核对三苏生卒、亲属、仕宦与地址，未接入站点数据',
        status: 'verified',
      },
      {
        name: 'Natural Earth 1:10m；OpenStreetMap',
        author: 'Natural Earth；© OpenStreetMap contributors',
        meta: 'Natural Earth 为公有领域；OSM 为 ODbL 1.0',
        usage: '项目内保留的自绘矢量底图数据（当前默认底图为 CCTS 瓦片，矢量方案备用）',
        status: 'verified',
      },
    ],
  },
  {
    id: 'visuals',
    title: '图片与视觉素材',
    items: [
      {
        name: '三苏人物头像',
        author: '本项目',
        meta: 'AI 生成的示意性肖像',
        usage: '仅用于界面头像位，不是历史画像，不作史料引用',
        status: 'verified',
      },
      {
        name: '首页卷轴立轴图',
        author: '本项目',
        meta: 'AI 生成的示意性素材（透明背景 PNG），右轴为镜像',
        usage: '首页卷轴左右立轴；非文物照片',
        status: 'verified',
      },
      {
        name: '卷轴裱边、纸纹',
        author: '本项目',
        meta: 'CSS 与 SVG 程序绘制',
        usage: '首页与页面装饰',
        status: 'verified',
      },
      {
        name: '印章「蘇」字小篆字形',
        author: 'Wikimedia Commons「File:蘇-seal.svg」（说文小篆）',
        meta: '公有领域（Public Domain）',
        url: 'https://commons.wikimedia.org/wiki/File:%E8%98%87-seal.svg',
        usage: '左上角站名印与卷轴落款印的印文；印框与残损为本项目绘制',
        status: 'verified',
      },
      {
        name: '字体（本地打包）',
        author: '霞鹜文楷、马善政、思源宋体；标题用演示秋鸿楷（节选四字）',
        meta: 'SIL OFL 1.1；文件置于 public/fonts 本地加载',
        usage: '全站排版，不依赖第三方字体 CDN',
        status: 'verified',
      },
    ],
  },
  {
    id: 'tech',
    title: '技术框架与开源资源',
    items: [
      { name: 'React 18.3', author: 'Meta', meta: 'MIT', usage: '界面组件', status: 'verified' },
      { name: 'TypeScript 5.6', author: 'Microsoft', meta: 'Apache-2.0', usage: '类型约束', status: 'verified' },
      { name: 'Vite 5.4', author: 'Vite 团队', meta: 'MIT', usage: '构建与本地预览', status: 'verified' },
      {
        name: '自建 hash 路由',
        author: '本项目',
        meta: '无第三方路由依赖',
        usage: '首页、地图、关于页之间的切换',
        status: 'verified',
      },
      {
        name: 'Web Mercator 投影',
        author: '本项目',
        meta: 'src/utils/projection.ts',
        usage: '现代经纬度与图上坐标的统一换算',
        status: 'verified',
      },
    ],
  },
];
