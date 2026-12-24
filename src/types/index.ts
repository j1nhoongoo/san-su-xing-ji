/**
 * 三苏行迹 · 全局类型定义
 *
 * 设计原则：
 * - 数据（data）、地图（map）、时间轴（timeline）、面板（panels）相互分离。
 * - 每一类历史实体都自带 sourceIds 与 verification 字段，
 *   以保证「史料可追溯」这一项目要求能在数据结构层面被强制表达。
 */

/* ------------------------------------------------------------------ */
/* 通用                                                                */
/* ------------------------------------------------------------------ */

/** 数据类型状态：本阶段大量数据为示例，必须显式标记，避免被误当作定论 */
export type DataStatus =
  /** 已通过 S/A 级史料交叉核验 */
  | 'verified'
  /** 已录入但尚未完成史料核验（第一阶段默认状态） */
  | 'needs-verification'
  /** 仅为占位 / 结构性示例，内容本身有待重写 */
  | 'placeholder';

/** 史料等级 */
export type SourceGrade = 'S' | 'A' | 'B' | 'C';

export interface Source {
  id: string;
  /** 文献名称 */
  title: string;
  /** 作者 / 编者 */
  author?: string;
  /** 成书或出版年代（展示用文本） */
  era?: string;
  grade: SourceGrade;
  /** 文献性质，例如「正史」「别集」「编年史」「今人研究」 */
  kind: string;
  /** 备注：说明该文献可支撑哪一类事实 */
  note?: string;
  url?: string;
}

/** 经纬度（技术定位参考，非宋代实际坐标） */
export interface LonLat {
  lon: number;
  lat: number;
}

/**
 * 历史日期。
 * 时间轴最终需支持到「年/月/日」，因此结构从一开始就按三级设计，
 * 当前阶段多数条目只填 year。
 */
export interface HistoricalDate {
  /** 公元纪年 */
  year: number;
  /** 公元月（1-12），未知则不填 */
  month?: number;
  /** 公元日，未知则不填 */
  day?: number;
  /** 宋代年号，例如「元丰」 */
  eraName?: string;
  /** 年号纪年，例如 3（即元丰三年） */
  eraYear?: number;
  /** 展示用文本，例如「元丰三年（1080）」 */
  label?: string;
}

/* ------------------------------------------------------------------ */
/* 人物                                                                */
/* ------------------------------------------------------------------ */

export type PersonId = 'su-xun' | 'su-shi' | 'su-zhe';

/** 人生阶段：把「时间 × 地点 × 情绪 × 主题」串成叙事单元 */
export interface LifeStage {
  id: string;
  personId: PersonId;
  /** 阶段名称，例如「贬谪黄州」 */
  name: string;
  start: HistoricalDate;
  end: HistoricalDate;
  /** 该阶段主要发生地 */
  placeIds: string[];
  /** 情绪关键词 */
  emotions: string[];
  /** 主题关键词 */
  themes: string[];
  summary: string;
  sourceIds: string[];
  verification: DataStatus;
}

export interface Person {
  id: PersonId;
  name: string;
  /** 字 */
  courtesyName?: string;
  /** 号 */
  pseudonym?: string;
  birth: HistoricalDate;
  death: HistoricalDate;
  /** 人物简介 */
  introduction: string;
  /** 在叙事中的一句定位，用于筛选器/图例 */
  tagline: string;
  /** 地图识别色（低饱和） */
  color: string;
  /** 路线之外的低透明版本色 */
  colorMuted: string;
  lifeStages: LifeStage[];
  sourceIds: string[];
  verification: DataStatus;
}

/* ------------------------------------------------------------------ */
/* 地点                                                                */
/* ------------------------------------------------------------------ */

export type PlaceType =
  /** 都城 / 陪都 */
  | 'capital'
  /** 府 / 州治 */
  | 'prefecture'
  /** 县 / 镇 */
  | 'county'
  /** 非行政区，如山川、寺观 */
  | 'landmark';

export interface Place {
  id: string;
  /** 今地名，作为主标题 */
  name: string;
  /** 宋代名称 */
  songName: string;
  /** 现代位置说明 */
  modernName: string;
  /** 所属宋代政区（路 / 府州） */
  adminRegion: string;
  coordinates: LonLat;
  type: PlaceType;
  /** 地点描述 */
  description: string;
  /** 与三苏的关系概述（面板首屏用） */
  relationSummary: string;
  relatedPersonIds: PersonId[];
  /** 人生阶段标签，例如「眉山成长」「黄州贬谪」 */
  stageLabels: string[];
  emotions: string[];
  themes: string[];
  eventIds: string[];
  workIds: string[];
  journeyIds: string[];
  sourceIds: string[];
  verification: DataStatus;
}

/* ------------------------------------------------------------------ */
/* 行程 / 路线                                                         */
/* ------------------------------------------------------------------ */

/** 行程性质，决定路线在地图上的语义 */
export type JourneyCategory =
  /** 赴任 */
  | 'official'
  /** 贬谪 / 远谪 */
  | 'demotion'
  /** 游历 / 迁居 */
  | 'travel'
  /** 奔丧 / 丁忧 */
  | 'mourning'
  /** 还朝 / 北归 */
  | 'return'
  /** 应试 / 入京 */
  | 'examination';

export interface JourneySegment {
  id: string;
  personId: PersonId;
  fromPlaceId: string;
  toPlaceId: string;
  departure: HistoricalDate;
  arrival: HistoricalDate;
  category: JourneyCategory;
  /** 出行原因 */
  reason: string;
  /** 途经说明；第一阶段部分长距离行程为简化直连，必须写明 */
  routeNote?: string;
  eventId?: string;
  /** 关联的作品 */
  workIds: string[];
  sourceIds: string[];
  verification: DataStatus;
}

export interface Journey {
  id: string;
  personId: PersonId;
  name: string;
  segments: JourneySegment[];
  summary: string;
  sourceIds: string[];
  verification: DataStatus;
}

/* ------------------------------------------------------------------ */
/* 历史事件                                                            */
/* ------------------------------------------------------------------ */

export interface HistoricalEvent {
  /** 独立于行程终点的事件起始地。没有核实点位时 placeIds 为空。 */
  openingPlace?: string;
  locationNote?: string;
  id: string;
  title: string;
  date: HistoricalDate;
  /** 事件起止（跨年事件，如黄州岁月） */
  endDate?: HistoricalDate;
  placeIds: string[];
  personIds: PersonId[];
  /** 背景 */
  background?: string;
  /** 起因 */
  cause?: string;
  /** 经过 */
  course: string;
  /** 结果 */
  result: string;
  /** 意义 */
  significance?: string;
  /** 情绪 */
  emotions: string[];
  /** 主题 */
  themes: string[];
  workIds: string[];
  sourceIds: string[];
  verification: DataStatus;
}

/* ------------------------------------------------------------------ */
/* 文学作品                                                            */
/* ------------------------------------------------------------------ */

export type WorkType = 'shi' | 'ci' | 'wen' | 'fu' | 'other';

/**
 * 作品评语
 *
 * 优先采用有明确出处的名家评语，此时填 attribution（评者与书名）；
 * 确实找不到可对应名家评语的篇目，才由编者自撰，此时不填 attribution，
 * 界面据此标注「编者拙见」，不与名家之语相混。
 */
export interface WorkReview {
  /** 评语正文 */
  text: string;
  /** 评者与出处，如「清代吴楚材、吴调侯《古文观止》」；缺省即编者自撰 */
  attribution?: string;
}

export interface Work {
  id: string;
  title: string;
  type: WorkType;
  authorId: PersonId;
  date: HistoricalDate;
  /** 创作 / 关联地点 */
  placeId?: string;
  eventId?: string;
  lifeStageId?: string;
  /**
   * 创作地点说明：当作品并非作于所挂地点时，说明实际书写地。
   * 缺省表示作品即作于所挂地点。
   */
  placeNote?: string;
  /** 摘句，用于面板中的文学回应 */
  excerpt?: string;
  /**
   * 完整原文（通行文本，待校勘）。展开后显示。
   * 暂未录入时为 undefined，界面显示「原文待补」，不编造文本。
   */
  text?: string;
  /** 评语：展开后显示 */
  review?: WorkReview;
  emotions: string[];
  themes: string[];
  sourceIds: string[];
  verification: DataStatus;
}

/* ------------------------------------------------------------------ */
/* 地图地理要素（数据层，与渲染分离）                                    */
/* ------------------------------------------------------------------ */

export type GeoCoords = [number, number][];

export interface GeoLine {
  id: string;
  name: string;
  coords: GeoCoords;
  /** 是否为示意线（河流走向、路界等） */
  schematic?: boolean;
  label?: LonLat;
  note?: string;
}

export interface GeoArea {
  id: string;
  name: string;
  coords: GeoCoords;
  schematic?: boolean;
  label?: LonLat;
  note?: string;
}

/**
 * 政治疆域实体（北宋与周边政权）
 *
 * 与 GeoArea 的区别：GeoArea 是单环的示意区块，Territory 是政治实体的完整边界，
 * 可含多环，且带政区基准年与政治关系（主体 / 周边）。
 */
export interface Territory {
  id: string;
  /** 中文政权名 */
  label: string;
  /** 数据源使用的原文名 */
  nameEn: string;
  /** primary = 本项目主体（北宋）；neighbor = 周边政权 */
  role: 'primary' | 'neighbor';
  /** 政区基准年（全图统一，不做逐年疆域插值） */
  basisYear: number;
  /** 政权名标注锚点，已检验落在该政权境内 */
  labelAt: LonLat;
  /** 外环列表（该数据集每条边界均为单环，无内洞） */
  rings: GeoCoords[];
  note: string;
}