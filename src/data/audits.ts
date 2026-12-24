/** 第一批：乌台诗案—黄州。按事实记录证据，不批量提升实体或道路的核验状态。 */
export interface AuditFinding {
  id: string;
  entityIds: string[];
  status: 'supported' | 'disputed' | 'pending';
  claim: string;
  finding: string;
  citations: {title: string; locator: string; url: string}[];
  limit?: string;
}

export const AUDIT_DATE = '2026-11-07';
const references = {
  biography: {title:'《宋史》',locator:'卷338·苏轼传',url:'https://zh.wikisource.org/wiki/宋史/卷338'},
  annals: {title:'《续资治通鉴长编》',locator:'卷301·元丰二年十二月庚申条（电子转录）',url:'https://m.gushiwen.cn/guwen/bookv_6d5d64d3f65e.aspx'},
  anguo: {title:'苏轼《黄州安国寺记》',locator:'首段、篇末署年月',url:'https://zh.wikisource.org/wiki/黃州安國寺記'},
  zhilin: {title:'苏轼《东坡志林》',locator:'卷一·送别·别文甫子辩',url:'https://zh.wikisource.org/wiki/東坡志林/卷一#別文甫子辯'},
  luancheng23: {title:'苏辙《栾城集》',locator:'卷23·筠州圣寿院法堂记、庐山栖贤寺新修僧堂记（四部丛刊本电子转录）',url:'https://zh.wikisource.org/zh-hans/欒城集_(四部叢刊本)/卷第二十三'},
  luancheng24: {title:'苏辙《栾城集》',locator:'卷24·武昌九曲亭记、黄州快哉亭记',url:'https://zh.wikisource.org/zh-hant/欒城集/24'},
  tgaz: {title:'复旦 CHGIS TGAZ',locator:'hvd_34389·黄州（885—1276）治所',url:'https://tgaz.fudan.edu.cn/tgaz/placename/hvd_34389'},
  geography: {title:'《宋史》',locator:'卷88·地理志·淮南西路·黄州',url:'https://zh.wikisource.org/wiki/宋史/卷088'},
  textbook: {title:'国家教育平台·语文九年级下册',locator:'印页69·定风波，注引《东坡乐府笺》卷二',url:'https://c1.ykt.cbern.com.cn/合并电子教材/0321/统编版/初中/语文/九年级/义务教育教科书·语文九年级下册.pdf'},
  edb: {title:'香港教育局刊载讲义《苏轼的人生路：失意、求索、超脱》',locator:'印页4·§3.6.1—3.6.2',url:'https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/resources/secondary-edu/lang/CDI020191559_notes.pdf'},
  chow: {title:'周策纵《苏轼〈念奴娇〉赤壁词格律与原文试考》',locator:'《中国语文通讯》第20期·印页19',url:'https://www.cuhk.edu.hk/ics/clrc/crcl_20/chow.pdf'},
  npm: {title:'国立故宫博物院·国宝聚焦2023-II',locator:'展件介绍·楔子',url:'https://theme.npm.edu.tw/Spotlight11204'},
  autograph: {title:'国立故宫博物院·宋苏轼书前赤壁赋卷',locator:'馆藏882·释文、作者自跋及内容简介',url:'https://digitalarchive.npm.gov.tw/Collection/Detail/882?dep=P'},
  night: {title:'苏轼《东坡志林》',locator:'卷一·记游·记承天夜游',url:'https://zh.wikisource.org/zh-hant/東坡志林/卷一#記承天夜遊'},
  long: {title:'龙榆生《唐宋名家词选》纪念网站转录',locator:'苏轼·卜算子，转引王文诰《苏诗总案》',url:'https://longyusheng.org/ci/sushi/26.html'},
  guangzhou: {title:'广州图书馆·讲座整理',locator:'2021-08-03·卜算子相关讲解',url:'https://www.gzlib.org.cn/ActivityReport/189092.jhtml'},
  huchai: {title:'胡仔《苕溪渔隐丛话》',locator:'前集卷39·东坡二，引山谷语',url:'https://zh.wikisource.org/zh-hant/苕溪漁隱叢話/前集39'},
  ezhou: {title:'鄂州市民政局·地名普查',locator:'2016-04-08·九曲亭',url:'https://mzj.ezhou.gov.cn/ztzl/dmpc/201604/t20160408_208695.html'},
  museum: {title:'河南博物院·揭秘开封城下城',locator:'2014-12-29·城摞城、城套城',url:'https://www.chnmus.net/ch/information/dynamic/details.html?id=510172655053866677'},
};

export const AUDIT_FINDINGS: AuditFinding[] = [
  {id:'wutai-order',entityIds:['ev-wutai','shi-s12','shi-s13'],status:'supported',claim:'湖州任职、押赴京师、责授黄州的先后',finding:'列传支持这几个履历节点的顺序。被捕与抵京入狱属于不同节点，原文案已拆开表述。',citations:[references.biography],limit:'精确被捕日、到狱日仍待案卷版本互校；不能据此确认中间道路。'},
  {id:'punishment-arrival',entityIds:['ev-wutai','ev-huangzhou','shi-s14','huangzhou'],status:'supported',claim:'黄州处分与实际抵达',finding:'《黄州安国寺记》记元丰二年十二月处分、翌年二月至黄；《别文甫子辩》自述元丰三年二月初一抵达。',citations:[references.anguo,references.zhilin],limit:'月份、日子均按宋历表达，未换填为公历月日；处分、启程和抵达不合并。'},
  {id:'huangzhou-end',entityIds:['ev-huangzhou','shi-s15'],status:'supported',claim:'元丰七年（1084）将离黄州',finding:'《黄州安国寺记》篇末记临汝之行，署元丰七年四月六日。',citations:[references.anguo],limit:'署记日期不能直接当作实际离城日期；后续江宁途中细节另核。'},
  {id:'zhe-junzhou',entityIds:['ev-wutai','zhe-s10','junzhou'],status:'supported',claim:'苏辙受处分与赴筠州',finding:'《长编》把监筠州盐酒税列在元丰二年年末处分中；苏辙自述元丰三年迁高安，并记该年夏六月过庐山。',citations:[references.annals,references.luancheng23],limit:'1080年抵筠可保留，具体抵达月日待核；途经庐山有据，不等于完整道路已核实。'},
  {id:'route-limits',entityIds:['shi-s12','shi-s13','shi-s14','zhe-s10'],status:'pending',claim:'实际旅行道路',finding:'本轮取得的是履历、端点和部分日期证据，地图曲线仍是端点间示意连接。',citations:[],limit:'不把动画轨迹标为真实古道，不依据线条推定沿途到访城市。'},
  {id:'huangzhou-point',entityIds:['huangzhou'],status:'supported',claim:'黄州治所的近似定位',finding:'CHGIS条目给出885—1276年黄州治所参考点：东经114.86549、北纬30.44699。项目现值114.87、30.45与其近似对应。',citations:[references.tgaz],limit:'这里只支持州治级近似定位，不支持赤壁、定惠院或创作地点的精确坐标。'},
  {id:'huangzhou-admin',entityIds:['huangzhou'],status:'pending',claim:'行政隶属应区分年代',finding:'《宋史》地理志列黄州于淮南西路；CHGIS条目另记1078—1085等时段的隶属变化，不能把固定底图当作逐年行政图。',citations:[references.geography,references.tgaz],limit:'本轮保留原底图和界面隶属字段，具体年份的路级隶属待进一步版本互核。'},
  {id:'other-coordinates',entityIds:['huzhou','junzhou','kaifeng'],status:'pending',claim:'精确治所、案狱与地点坐标',finding:'本轮未取得足够资料把现有近似坐标提升为建筑或历史遗址精确点位。',citations:[],limit:'开封地点标记也不能等同于御史台狱址。'},
  {id:'kaifeng-overlap',entityIds:['kaifeng'],status:'supported',claim:'开封古今城址关系',finding:'河南博物院说明历代城址叠压、相套。旧核验文档将古今开封概括为“位置不重合”过于绝对，应撤回该示例。',citations:[references.museum],limit:'城址叠压仍不能证明某一个现代中心点就是宋代特定官署位置。'},
  {id:'dingfengbo-date',entityIds:['w-dingfengbo'],status:'supported',claim:'定风波题序与黄州沙湖关联',finding:'教材注明元丰五年（1082）三月七日沙湖道中遇雨，注引《东坡乐府笺》卷二。',citations:[references.textbook],limit:'题序纪事日期按宋历保留；不推定当天落笔或精确坐标。'},
  {id:'niannujiao-date',entityIds:['w-niannujiao'],status:'disputed',claim:'念奴娇·赤壁怀古的系年',finding:'讲义并列傅藻元丰五年（1082）与王文诰元丰四年（1081）说；周策纵论文采用1082黄州说。页面保留1082并注明异说。',citations:[references.edb,references.chow],limit:'本轮没有核读两部系年著作原刻或点校本，暂不裁决；不把它与前赋视为同日创作。'},
  {id:'chibifu-date',entityIds:['w-chibifu'],status:'supported',claim:'前赤壁赋与黄州、1082年七月',finding:'故宫馆藏说明及自跋支持作品作于元丰五年，文中记七月既望泛舟。手卷次年书写，不能与初作年混同。',citations:[references.autograph],limit:'记游时点不直接等于精确落笔日；黄州赤壁不据此认定为三国赤壁战场。'},
  {id:'houchibifu-date',entityIds:['w-houchibifu'],status:'supported',claim:'后赤壁赋与1082年十月',finding:'故宫展览说明把两赋分别系于元丰五年七月、十月；后赋开篇所记为该年十月望。',citations:[references.npm],limit:'保留宋历纪事时间，不推定精确写作日或现代地理点位。'},
  {id:'busuanzi-date',entityIds:['w-busuanzi-huangzhou'],status:'disputed',claim:'卜算子的具体系年',finding:'黄州关联有早期词话支持；龙榆生词选转引壬戌（1082）说，现代讲解另有初到黄州说。现有1082不宜显示为无争议定论。',citations:[references.huchai,references.long,references.guangzhou],limit:'广州图书馆整理有年号与年份不合的笔误，只作异说线索；王文诰原书仍待校读。'},
  {id:'busuanzi-review',entityIds:['w-busuanzi-huangzhou'],status:'supported',claim:'黄庭坚评语的转引出处',finding:'胡仔前集卷39引山谷评此词，可支持现有黄庭坚短评的归属。',citations:[references.huchai],limit:'该评语不支持精确作年；本轮核读电子转录，未作原刻影印校勘。'},
  {id:'chengtian-date',entityIds:['w-jichengtiansi'],status:'supported',claim:'承天寺夜游的纪事年月',finding:'《东坡志林》卷一记元丰六年（1083）十月十二日夜与张怀民夜游，按宋历表达。',citations:[references.night],limit:'这是文中夜游时点，不宣称当天完成写作。'},
  {id:'kuaizai-place',entityIds:['w-kuangzaiting-ji'],status:'supported',claim:'黄州快哉亭记：题名、落款与创作地分开',finding:'《栾城集》卷24篇末署元丰六年十一月朔日，所写为齐安张梦得之亭。',citations:[references.luancheng24],limit:'不能据题名推定苏辙亲临黄州；筠州只保留为任职背景关联，具体写作地待核。'},
  {id:'jiuqu-place',entityIds:['w-wuchang-jiuqu'],status:'pending',claim:'武昌九曲亭记的描写地与写作地',finding:'原文写苏轼往游黄州对岸武昌诸山；鄂州地名资料把九曲亭对应于今鄂州西山。',citations:[references.luancheng24,references.ezhou],limit:'1082作年与筠州写作地仍待核；删去“黄州武昌西山”及“苏辙非亲至武昌”的定论。'},
  {id:'review-citations',entityIds:['w-dingfengbo','w-niannujiao','w-chibifu','w-houchibifu','w-kuangzaiting-ji'],status:'pending',claim:'名家评语的原书位置',finding:'本轮尚未取得这些既有短评对应的原书卷页，页面已提示引文出处待核。',citations:[],limit:'未核到不等于判为伪引；后续需逐条核查郑文焯、杨慎、茅坤或金圣叹的原书。'},
];

export function getAuditFindings(entityIds: string[]): AuditFinding[] {
  return AUDIT_FINDINGS.filter(finding => finding.entityIds.some(id => entityIds.includes(id)));
}
