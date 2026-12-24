import { EVENT_MAP } from './index';
import type { PersonId } from '../types';
import { eventPosition } from '../playback/journeyPlayback';

export type Audience = PersonId | 'all';
export interface Story {
  date: string;
  title: string;
  where: string;
  at: number;
  paragraphs: string[];
  impact: string;
  sources: string[];
  works?: string[];
  note?: string;
}
const xun = '欧阳修《故霸州文安县主簿苏君墓志铭》';
const shi = '《宋史》卷三三八·苏轼传';
const zhe = '《宋史》卷三三九·苏辙传';
const archive: Record<string, Story> = {
  capital: {
    date: '1056—1057', title: '一门三士，名动京师', where: '眉山至汴京 · 苏洵父子',
    at: eventPosition('ev-chushu','all').position,
    paragraphs: [
      '嘉祐元年，苏洵带着两个儿子离开眉山。此行，兄弟二人要参加科举，父亲随身带着的则是自己多年读书、论政的文章。',
      '苏洵二十七岁才发愤读书。他在写给欧阳修的信中回忆，自己曾把旧作数百篇付之一炬，闭门苦读。到了京师，欧阳修读到他的《权书》《衡论》等文章，后来把这二十二篇文章荐给朝廷。',
      '次年春，苏轼、苏辙同登进士第。父子三人由两条不同的路走进了京师文坛。'],
    impact: '读《名二子说》，还能听见这位父亲在两子成名之前，对他们各自性情的担忧与期许。',
    sources: [xun,'苏洵《上欧阳内翰第一书》','欧阳修《荐布衣苏洵状》',zhe],
    works: ['w-ming-erzi-shuo','w-shang-hantaiwei-shu'],
  },
  snow: {
    date: '1061', title: '雪泥鸿爪，兄弟初别', where: '汴京 · 郑州 · 渑池',
    at: eventPosition('ev-zhike','all').position,
    paragraphs: [
      '兄弟同应制科，苏辙在答卷中直陈朝政得失。考官有人赞许，有人主张黜落。仁宗认为，既然以直言求才，怎能又因直言弃人？苏辙最终入等。',
      '苏轼受命赴凤翔，苏辙请求留京奉养父亲。冬天，苏辙送兄长到郑州，分手后写下《怀渑池寄子瞻兄》，追忆从前同行时在渑池寺壁题诗的往事。',
      '苏轼以《和子由渑池怀旧》作答。老僧已逝，寺壁已坏，当年的题字也无从再寻。'],
    impact: '首页卷轴上的飞鸿与雪泥就出自这首和诗。墙上的字消失了，兄弟往还的两首诗却留下了那段路。',
    note: '郑州是分别地，渑池是追忆之地。地图仅示汴京至凤翔的行程。',
    sources: [zhe,'苏辙《怀渑池寄子瞻兄》','苏轼《和子由渑池怀旧》'], works:['w-mianchi-huaijiu'],
  },
  father: {
    date:'1066', title:'百卷礼书，父子永别', where:'汴京 · 眉州彭山',
    at:1066,
    paragraphs:[
      '晚年的苏洵接到一项差事，整理北宋开国以来的礼制沿革。他领的是霸州文安县主簿的俸禄，修书却在京师。',
      '苏洵与姚辟合修《太常因革礼》，共一百卷。欧阳修在墓志中写道，礼书刚呈上去，朝廷还没来得及回复，苏洵便病逝了。',
      '治平三年四月，朝廷命有司备舟。苏轼、苏辙护送父亲的灵柩返蜀，次年葬于眉州彭山县安镇乡可龙里。'],
    impact:'十年前，父亲带着两个儿子出蜀。如今兄弟护丧归乡，仕途暂时中断。此后地图上继续远行的，只有兄弟二人。',
    sources:[xun,'《宋史》卷四四三·苏洵传'],works:['w-liuguolun'],
  },
  case: {
    date:'1079—1084', title:'乌台诗案，两地人生', where:'湖州 · 汴京 · 黄州 · 筠州',
    at:eventPosition('ev-wutai','all').position,
    paragraphs:[
      '苏轼到任湖州后，照例向皇帝上表谢恩。御史从《湖州谢上表》和他的诗作中摘出语句，指控他讥讽朝政。',
      '苏轼在湖州被捕，押回京师受审。御史台又称乌台，诗案由此得名。苏辙上书，请求交出自己的官职为兄长赎罪。',
      '元丰二年岁末，苏轼被责授黄州团练副使，苏辙也受牵连。次年，一人抵黄州，一人赴筠州监盐酒税。'],
    impact:'苏轼在黄州躬耕东坡，写下赤壁二赋。远在筠州的苏辙，也为黄州的一座亭子写下《黄州快哉亭记》。',
    sources:[shi,zhe,'苏辙《为兄轼下狱上书》'],works:['w-chibifu','w-kuangzaiting-ji'],
  },
  north: {
    date:'1089—1090', title:'奉使契丹，北望燕山', where:'苏辙 · 汴京至辽境',
    at:1089,
    paragraphs:[
      '宋辽两国定期互派使臣，为对方君主祝寿。元祐四年，苏辙奉命出使辽国，向辽道宗贺寿。',
      '一路北行，过白沟，入燕地。驿馆、山川和沿途风俗都进入他的诗里。风起神水馆时，他还写了四首绝句，寄给远在南方的苏轼。',
      '次年初，苏辙启程南归。再过桑干河，他笔下已有辽人送客、临别难舍的情景。'],
    impact:'《奉使契丹二十八首》把一次朝廷的礼仪往来，写成了可以沿途阅读的出使见闻。',
    note:'本篇按出使年份讲述。沿途驿站尚未逐一定位，地图头像只表示已收录的行程。',
    sources:['苏辙《奉使契丹二十八首》','《和苏辙一起出使辽国》'],
  },
  parting: {
    date:'1094—1097', title:'岭南万里，兄弟永诀', where:'藤州相逢 · 雷州分别',
    at:1097,
    paragraphs:[
      '哲宗亲政后，朝廷重行新法。曾在元祐年间任职的兄弟二人相继遭贬。苏轼到了惠州，苏辙也几经迁转。',
      '绍圣四年，苏轼奉命赴海南昌化军，苏辙被贬雷州。两条南行的路在藤州交会，兄弟终于可以结伴走一程。',
      '到了雷州，苏辙留下，苏轼继续南行，渡海赴海南。后来两人都获准北归，却终其一生再也没有相见。'],
    impact:'三十六年前，苏辙送兄长到郑州。那次分别留下了渑池唱和，这次同行则成了兄弟最后的相聚。',
    note:'藤州、雷州的会面地点尚待考订。图中南迁路线为简化示意。',
    sources:[shi,zhe,'苏辙《亡兄子瞻端明墓志铭》'],works:['w-duhai'],
  },
  end: {
    date:'1101—1112',title:'半生山河，三苏终卷',where:'常州 · 颍昌 · 郏城',at:1112,
    paragraphs:[
      '获赦北归后，兄弟各走一途。建中靖国元年，苏轼在常州病逝。苏辙为他撰写墓志，从兄长的少年往事写到最后一程。',
      '苏辙晚年居颍昌，自号颍滨遗老，整理旧稿，回顾一生。政和二年，苏辙去世，葬在汝州郏城县兄长墓旁。',
      '父亲苏洵的墓在蜀地彭山。今天河南郏县三苏坟中的苏洵墓为衣冠冢。'],
    impact:'从眉山出发的三个人，最后留下了散落各地的文章。再看这张地图，黄州的一座亭、渑池的一面墙，都能把分隔两地的人重新联系起来。',
    sources:[xun,'苏辙《亡兄子瞻端明墓志铭》',zhe],works:['w-mianchi-huaijiu','w-kuangzaiting-ji'],
  },
  shiEnd: {
    date:'1100—1101',title:'渡海北归，长眠常州',where:'海南至常州 · 苏轼',at:1101,
    paragraphs:['徽宗即位后，苏轼获准内移。他渡海离开海南，经廉州继续北上。','北归途中，苏轼病情加重。建中靖国元年六月抵达常州，七月病逝，次年葬于汝州郏城县小峨眉山下。'],
    impact:'苏辙为兄长撰写墓志。兄弟间持续数十年的唱和，至此有了最后的追记。',sources:[shi,'苏辙《亡兄子瞻端明墓志铭》'],works:['w-duhai'],
  },
};

function eventStory(id: string, title: string, where: string, impact: string, sources: string[]) {
  const event = EVENT_MAP[id];
  return {date:String(event.date.year), title, where, at:eventPosition(id,'all').position,
    paragraphs:[event.course, event.result], impact, sources};
}
archive.river = eventStory('ev-second-departure','再度出蜀，江上唱和','苏洵父子 · 眉山至江陵','上次父子出蜀是为赴考，这一次沿江同行，父子把旅途见闻写进了同一部诗集。',['苏轼《南行前集叙》']);
archive.flood = eventStory('ev-xuzhou','黄河决口，徐州守城','苏轼 · 徐州','水退之后，苏轼请求加固城防，将临时抢险延续为长期防洪。',[shi]);
archive.lake = eventStory('ev-west-lake','疏浚西湖，筑堤通行','苏轼 · 杭州','清出的葑泥成了筑堤的材料。百姓从此多了一条横跨西湖的通道。',[shi,'苏轼《乞开杭州西湖状》']);
archive.court = eventStory('ev-shangshu','位列执政，朝堂议边','苏辙 · 汴京','面对宋夏边界争端，苏辙主张先辨曲直，再议用兵。他向朝廷追问，守边将领是否也遵守了约定。',[zhe]);

/** 供主题路线按 key 取用同一份已整理的故事文稿，避免重复撰写史实。 */
export const STORY_ARCHIVE = archive;

const sequences = {
  all:['capital','snow','father','case','north','parting','end'],
  'su-xun':['capital','river','father'],
  'su-shi':['snow','flood','case','lake','parting','shiEnd'],
  'su-zhe':['snow','case','north','court','end'],
};
export function storiesFor(person: Audience) {
  return sequences[person].map(key => archive[key]);
}
