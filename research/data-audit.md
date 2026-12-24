# 《三苏行迹》历史数据审计报告

> 第三阶段 · 第一部分交付物
> 审计日期：**2026-10-09**
> 审计对象：`src/types/index.ts`、`src/data/{people,places,journeys,events,works,sources,geography,index}.ts`
> 审计方式：**只读**。将 `src/data/index.ts` 与 `src/data/geography.ts` 经项目内 esbuild 打包为 CJS，在 Node 20 中加载，**直接读取真实导出对象**做计算，不依赖人工摘抄。审计脚本置于 `/tmp/sansu-audit/`，未写入项目，未修改任何数据文件。

---

## 0. 结论摘要（先看这一段）

1. **全库 114 条实体记录中，`verified` 为 0 条。** 现状与「不得批量改为 verified」的要求一致，没有任何一条可以直接升级。
2. **引用完整性 PASS**：所有 `sourceIds` 与所有外键（placeId / eventId / lifeStageId / fromPlaceId / toPlaceId）均可解析，**0 悬空**；**无重复 id**；18 篇作品全部被至少一个地点引用（不会出现「录了却不显示」）。
3. **发现 11 类具体问题**（见 §9）。其中：
   - **叙述与数据不符** 5 类（事件 id 名实不符、目的地字段与叙述不符、任命日当作抵达日、事件 workIds 与地点 workIds 不同步、作品创作地点为近似推定）；
   - **史实存疑而未标注** 2 类（系年有争议、地理底图年代基准混用）；
   - **结构性缺陷** 4 类（现代坐标冒充宋代位置、33/45 段无途经说明、人生阶段时间断档、类型系统缺少记录核验所需的字段）。
4. 老师提出的两个问题，在本报告中分别落到 **§9.5、§9.6（地图）** 与 **§9.1–§9.4、§9.9、§10（生平）**。**现有数据不足以支撑任何一条「已核验」声明。**
5. **一个关键判据**：`sourceIds` 里有书目，**不等于**事实已被核验。《宋史》被引用 89 次，但这 89 次引用中**没有一次标注卷次或篇名**。书目存在 ≠ 证据成立。

---

## 1. 数量统计

| 类别 | 数量 | 备注 |
|---|---|---|
| 人物 Person | 3 | 苏洵、苏轼、苏辙 |
| 人生阶段 LifeStage | 15 | 苏洵 2 / 苏轼 7 / 苏辙 6 |
| 地点 Place | 26 | 全部 `needs-verification` |
| 行程 Journey | 3 | 每人一条主干行程 |
| 行程段 JourneySegment | 45 | 苏洵 4 / 苏轼 27 / 苏辙 14 |
| 历史事件 HistoricalEvent | 7 | |
| 作品 Work | 18 | 苏洵 2 / 苏轼 14 / 苏辙 2 |
| 史料 Source | 9 | S×6 / A×1 / B×1 / C×1 |
| **实体记录合计** | **114** | 不含 Source（Source 无 verification 字段） |
| 时间轴区间 | 1009 – 1112 | 苏洵生年 → 苏辙卒年 |

---

## 2. 核验状态分布

| 类别 | verified | needs-verification | placeholder | disputed |
|---|---|---|---|---|
| 人物 | 0 | 3 | 0 | 类型不支持 |
| 人生阶段 | 0 | 15 | 0 | 类型不支持 |
| 地点 | 0 | 26 | 0 | 类型不支持 |
| 行程 | 0 | 3 | 0 | 类型不支持 |
| 行程段 | 0 | 45 | 0 | 类型不支持 |
| 事件 | 0 | 7 | 0 | 类型不支持 |
| 作品 | 0 | 18 | 0 | 类型不支持 |
| **合计** | **0** | **114** | **0** | — |

**必须区分两件事：**
- `Source.grade`（S/A/B/C）是**文献等级**，描述「这类文献有多可信」；
- `verification` 是**核验状态**，描述「这条记录有没有实际核对过」。

两者不是一回事。现有 9 条史料都标了等级，但它们支撑的 114 条记录**全部未经核验**。

---

## 3. 引用完整性（脚本核对结果）

| 检查项 | 结果 |
|---|---|
| `sourceIds` → `SOURCES` | **PASS**，0 悬空 |
| `place.workIds` / `eventIds` / `journeyIds` / `relatedPersonIds` | **PASS**，0 悬空 |
| `segment.fromPlaceId` / `toPlaceId` / `eventId` / `workIds` | **PASS**，0 悬空 |
| `work.placeId` / `eventId` / `lifeStageId` | **PASS**，0 悬空 |
| `lifeStage.placeIds` / `sourceIds` | **PASS**，0 悬空 |
| 重复 id | **PASS**，0 处 |
| 作品是否被地点引用 | **18/18 全部被引用**，无孤儿作品 |

> 结论：**结构上是健康的**。问题不在结构，而在内容是否成立。

---

## 4. 史料来源被引用次数

| sourceId | 标题 | 等级 | 性质 | 被引用次数 |
|---|---|---|---|---|
| `src-songshi` | 《宋史》 | S | 正史 | **89** |
| `src-xuzizhitongjian` | 《续资治通鉴长编》 | S | 编年史 | 20 |
| `src-dongpo-quanji` | 《苏轼诗集》《苏轼文集》 | S | 别集 | 36 |
| `src-luanchengji` | 《栾城集》 | S | 别集 | 25 |
| `src-jiaoyouji` | 《嘉祐集》 | S | 别集 | 6 |
| `src-dongpo-zhiLin` | 《东坡志林》《仇池笔记》 | S | 笔记 | **0** |
| `src-wangshuizhao` | 王水照《苏轼传》 | A | 学术传记 | 14 |
| `src-sansuci-museum` | 眉山三苏祠博物馆 陈列与说明 | B | 博物馆 | 1 |
| `src-baike` | 通用百科条目 | C | 网络资料 | **0** |

发现两处问题：

- **`src-dongpo-zhiLin` 被引用 0 次**，是一条「只挂在书目里」的来源。且其 id 大小写不规范（`zhiLin` 混用了大写 L），与其余全部小写短横线的命名约定不一致。
- **`src-baike`（C 级）被引用 0 次**。C 级按项目约定「只能用于寻找线索」，目前未被用于任何记录，属正常；但既然未使用，应考虑是否保留在公开书目中。
- **最重要的一点**：被引用次数**不能**说明事实已被核验。89 次《宋史》引用中，**没有一处标注卷次、篇名或页码**，因此无法据以复核。这正是需要 `evidence` 级字段的原因（见 §9.11 与 `verification-rules.md`）。

---

## 5. 地点逐条明细（26 条）

> 坐标均为**现代经纬度**，仅供技术定位；数据层**没有** `coordSource` / `coordEra` 字段，因此**无法记录**「这个坐标从哪来、对应哪一年」。26 条坐标全部落在图幅范围（lon 100–123, lat 17–42）内。

| id | 今名 | 宋称 | 现代位置 | 所属宋代政区 | lat, lon | 类型 | 关联事件 | 关联作品 | sourceIds | 核验 |
|---|---|---|---|---|---|---|---|---|---|---|
| meishan | 眉山 | 眉州 | 今四川眉山 | 成都府路 · 眉州 | 30.05, 103.85 | prefecture | ev-chushu, ev-father-mourning | — | src-songshi, src-sansuci-museum | needs-verification |
| chengdu | 成都 | 成都府 | 今四川成都 | 成都府路 · 成都府 | 30.66, 104.07 | prefecture | ev-chushu | — | src-songshi | needs-verification |
| kaifeng | 开封 | 东京开封府（汴京） | 今河南开封 | 京畿路 · 开封府 | 34.80, 114.31 | capital | ev-chushu, ev-wutai, ev-yuanyou | w-liuguolun, w-guanzhonglun, w-shang-hantaiwei-shu | src-songshi, src-xuzizhitongjian | needs-verification |
| fengxiang | 凤翔 | 凤翔府 | 今陕西宝鸡凤翔 | 秦凤路 · 凤翔府 | 34.52, 107.40 | prefecture | — | w-mianchi-huaijiu | src-songshi, src-dongpo-quanji | needs-verification |
| hangzhou | 杭州 | 杭州 | 今浙江杭州 | 两浙路 · 杭州 | 30.25, 120.17 | prefecture | ev-yuanyou | w-wanghulou, w-yinhu-shang | src-songshi, src-dongpo-quanji | needs-verification |
| huzhou | 湖州 | 湖州 | 今浙江湖州 | 两浙路 · 湖州 | 30.89, 120.09 | prefecture | ev-wutai | — | src-songshi, src-xuzizhitongjian | needs-verification |
| mizhou | 密州 | 密州 | 今山东诸城 | 京东东路 · 密州 | 35.99, 119.41 | prefecture | — | w-shuidiaogetou, w-jiangchengzi, w-mizhou-chulie | src-songshi, src-dongpo-quanji | needs-verification |
| xuzhou | 徐州 | 徐州 | 今江苏徐州 | 京东西路 · 徐州 | 34.26, 117.19 | prefecture | — | w-huanxisha-zaohua | src-songshi | needs-verification |
| huangzhou | 黄州 | 黄州 | 今湖北黄冈 | 淮南西路 · 黄州 | 30.45, 114.87 | prefecture | ev-huangzhou, ev-wutai | w-chibifu, w-houchibifu, w-niannujiao, w-dingfengbo, w-busuanzi-huangzhou | src-songshi, src-dongpo-quanji, src-wangshuizhao | needs-verification |
| yingzhou | 颍州 | 颍州 | 今安徽阜阳 | 京西北路 · 颍州 | 32.89, 115.82 | prefecture | ev-yuanyou | — | src-songshi | needs-verification |
| yangzhou | 扬州 | 扬州 | 今江苏扬州 | 淮南东路 · 扬州 | 32.39, 119.42 | prefecture | ev-yuanyou | — | src-songshi | needs-verification |
| dingzhou | 定州 | 定州 | 今河北定州 | 河北西路 · 定州 | 38.52, 114.99 | prefecture | ev-shaosheng | — | src-songshi | needs-verification |
| huizhou | 惠州 | 惠州 | 今广东惠州 | 广南东路 · 惠州 | 23.11, 114.42 | prefecture | ev-shaosheng | w-shilizhi | src-songshi, src-dongpo-quanji | needs-verification |
| danzhou | 儋州 | 儋州（昌化军） | 今海南儋州 | 广南西路 · 昌化军 | 19.52, 109.58 | prefecture | ev-shaosheng | — | src-songshi, src-dongpo-quanji | needs-verification |
| lianzhou | 廉州 | 廉州（合浦） | 今广西合浦 | 广南西路 · 廉州 | 21.66, 109.20 | prefecture | ev-north-return | w-duhai | src-songshi | needs-verification |
| changzhou | 常州 | 常州 | 今江苏常州 | 两浙路 · 常州 | 31.81, 119.97 | prefecture | ev-north-return | — | src-songshi | needs-verification |
| ruzhou | 汝州 | 汝州 | 今河南汝州 | 京西北路 · 汝州 | 34.17, 112.84 | prefecture | ev-shaosheng | — | src-songshi | needs-verification |
| yingtianfu | 应天府 | 应天府（南京） | 今河南商丘 | 京东西路 · 应天府 | 34.41, 115.66 | capital | — | — | src-luanchengji | needs-verification |
| chenzhou | 陈州 | 陈州 | 今河南淮阳 | 京西北路 · 陈州 | 33.73, 114.88 | prefecture | — | — | src-luanchengji | needs-verification |
| qizhou | 齐州 | 齐州 | 今山东济南 | 京东东路 · 齐州 | 36.65, 117.12 | prefecture | — | — | src-luanchengji | needs-verification |
| junzhou | 筠州 | 筠州 | 今江西高安 | 江南西路 · 筠州 | 28.42, 115.38 | prefecture | ev-wutai | w-kuangzaiting-ji | src-songshi, src-luanchengji | needs-verification |
| xunzhou | 循州 | 循州 | 今广东河源龙川 | 广南东路 · 循州 | 24.10, 115.26 | prefecture | ev-shaosheng | — | src-songshi, src-luanchengji | needs-verification |
| yingchang | 颍昌 | 颍昌府 | 今河南许昌 | 京西北路 · 颍昌府 | 34.04, 113.85 | prefecture | ev-north-return | — | src-songshi, src-luanchengji | needs-verification |
| jiangling | 江陵 | 江陵府（荆州） | 今湖北荆州 | 荆湖北路 · 江陵府 | 30.33, 112.24 | prefecture | ev-chushu | — | src-songshi, src-dongpo-quanji | needs-verification |
| jiangning | 江宁 | 江宁府（金陵） | 今江苏南京 | 江南东路 · 江宁府 | 32.06, 118.80 | prefecture | — | — | src-songshi, src-wangshuizhao | needs-verification |
| dengzhou | 登州 | 登州 | 今山东蓬莱 | 京东东路 · 登州 | 37.81, 120.76 | prefecture | ev-yuanyou | — | src-songshi | needs-verification |

**关于「坐标来源」**：全部 26 条**没有一条**记录坐标来源。现有坐标看上去接近现代城市中心点，因此更可能是「取今地定位」，而不是「考订宋代州治位置」。开封尤其需要注意：宋代汴京城已毁于黄河泛滥，今开封城与宋城位置并不重合。**不得将现有坐标称为「宋代坐标」。**

---

## 6. 行程段逐条明细（45 条）

> 全部 45 段的 `verification` 均为 `needs-verification`。**没有一段**标注了出发地的「任命日」与「抵达日」的区分。

| 段 id | 人物 | 出发地 | 目的地 | 出发 | 到达 | 类型 | 原因 | 途经说明 | eventId | sourceIds |
|---|---|---|---|---|---|---|---|---|---|---|
| xun-s1 | 苏洵 | 眉山 | 开封 | 嘉祐元年（1056） | 1056 | 应试 | 携二子入京应试，以文章谒见欧阳修等 | 陆路经剑门、关中而东，简化为直连 | ev-chushu | songshi, wangshuizhao |
| xun-s2 | 苏洵 | 开封 | 眉山 | 1057 | 1057 | 丧葬 | 妻程氏卒于乡，父子归蜀奔丧 | — | **ev-father-mourning** | songshi |
| xun-s3 | 苏洵 | 眉山 | 江陵 | 嘉祐四年（1059） | 1059 | 游历 | 服除，举家出蜀赴京，取岷江—长江水路 | 水路仅保留江陵为中段节点 | ev-chushu | songshi, dongpo-quanji, luanchengji |
| xun-s4 | 苏洵 | 江陵 | 开封 | 1059 | 1060 | 应试 | 自江陵北上入京，后授秘书省校书郎等 | — | ev-chushu | songshi, jiaoyouji |
| shi-s1 | 苏轼 | 眉山 | 开封 | 嘉祐元年（1056） | 1056 | 应试 | 随父入京应试，次年中进士 | 陆路经剑门、关中而东，简化为直连 | ev-chushu | songshi |
| shi-s2 | 苏轼 | 开封 | 眉山 | 1057 | 1057 | 丧葬 | 母程氏卒，父子奔丧归蜀 | — | **ev-father-mourning** | songshi |
| shi-s3 | 苏轼 | 眉山 | 江陵 | 1059 | 1059 | 游历 | 服除出蜀，沿长江水路东下赴京 | 水路仅保留江陵节点 | ev-chushu | songshi, dongpo-quanji |
| shi-s4 | 苏轼 | 江陵 | 开封 | 1059 | 1060 | 应试 | 入京，嘉祐六年应制科入等 | — | ev-chushu | songshi |
| shi-s5 | 苏轼 | 开封 | 凤翔 | 嘉祐六年（1061） | 1061 | 赴任 | 签书凤翔府判官 | — | — | songshi, dongpo-quanji |
| shi-s6 | 苏轼 | 凤翔 | 开封 | 治平元年（1064） | 1064 | 还朝 | 凤翔任满还朝，判登闻鼓院 | — | — | songshi |
| shi-s7 | 苏轼 | 开封 | 眉山 | 治平三年（1066） | 1066 | 丧葬 | 父苏洵卒于京师，与弟扶丧归蜀 | — | ev-father-mourning | songshi |
| shi-s8 | 苏轼 | 眉山 | 开封 | 熙宁二年（1069） | 1069 | 还朝 | 服除还朝，因论新法不便而屡遭外放 | — | — | songshi, xuzizhitongjian |
| shi-s9 | 苏轼 | 开封 | 杭州 | 熙宁四年（1071） | 1071 | 赴任 | 出为杭州通判 | — | — | songshi |
| shi-s10 | 苏轼 | 杭州 | 密州 | 熙宁七年（1074） | 1074 | 赴任 | 移知密州，赈济蝗旱 | — | — | songshi, dongpo-quanji |
| shi-s11 | 苏轼 | 密州 | 徐州 | 熙宁十年（1077） | 1077 | 赴任 | 移知徐州，次年率军民抗御黄河决口 | — | — | songshi |
| shi-s12 | 苏轼 | 徐州 | 湖州 | 元丰二年（1079） | 1079 | 赴任 | 移知湖州，上《湖州谢上表》 | — | ev-wutai | xuzizhitongjian |
| shi-s13 | 苏轼 | 湖州 | 开封 | 1079 | 1079 | 贬谪 | 七月被逮赴御史台狱，乌台诗案发 | — | ev-wutai | songshi, xuzizhitongjian |
| shi-s14 | 苏轼 | 开封 | 黄州 | 元丰三年（1080） | 1080 | 贬谪 | 责授黄州团练副使、本州安置 | — | ev-huangzhou | songshi, dongpo-quanji |
| shi-s15 | 苏轼 | 黄州 | **江宁** | 元丰七年（1084） | 1084 | 还朝 | **量移汝州**，途中过庐山、金陵 | 简化直连，实际经九江、池州等地 | — | wangshuizhao |
| shi-s16 | 苏轼 | 江宁 | 常州 | 元丰八年（1085） | 1085 | 游历 | 途中上表乞居常州，未至汝州而定居常州 | — | — | songshi |
| shi-s17 | 苏轼 | 常州 | 登州 | 1085 | 1085 | 赴任 | 复朝奉郎知登州，到任五日即召还 | — | ev-yuanyou | songshi |
| shi-s18 | 苏轼 | 登州 | 开封 | 1085 | 1085 | 还朝 | 召还京师，元祐间累迁翰林学士、知制诰 | — | ev-yuanyou | songshi, xuzizhitongjian |
| shi-s19 | 苏轼 | 开封 | 杭州 | 元祐四年（1089） | 1089 | 赴任 | 以龙图阁学士知杭州，疏浚西湖、筑堤 | — | ev-yuanyou | songshi |
| shi-s20 | 苏轼 | 杭州 | **颍州** | 元祐六年（1091） | 1091 | 赴任 | **召还为翰林学士承旨，复出知颍州**（中间汴京往返被并入一段） | — | ev-yuanyou | songshi |
| shi-s21 | 苏轼 | 颍州 | 扬州 | 元祐七年（1092） | 1092 | 赴任 | 移知扬州，半年而召还 | — | ev-yuanyou | songshi |
| shi-s22 | 苏轼 | 扬州 | 开封 | 1092 | 1092 | 还朝 | 召还京师，迁礼部尚书、端明殿学士 | — | ev-yuanyou | songshi |
| shi-s23 | 苏轼 | 开封 | 定州 | 元祐八年（1093） | 1093 | 赴任 | 出知定州，整饬边防军备 | — | ev-shaosheng | songshi |
| shi-s24 | 苏轼 | 定州 | 惠州 | 绍圣元年（1094） | 1094 | 贬谪 | 落职知英州，未至改贬惠州安置 | 简化直连，实际经汴京、扬州、赣州等地 | ev-shaosheng | songshi, xuzizhitongjian |
| shi-s25 | 苏轼 | 惠州 | 儋州 | 绍圣四年（1097） | 1097 | 贬谪 | 再贬儋州（昌化军）安置，渡海逾岭 | 简化直连，实际经广州、雷州渡海 | ev-shaosheng | songshi, dongpo-quanji |
| shi-s26 | 苏轼 | 儋州 | 廉州 | 元符三年（1100） | 1100 | 还朝 | 遇赦量移廉州，渡海北归 | — | ev-north-return | songshi |
| shi-s27 | 苏轼 | 廉州 | 常州 | 1100 | 1101 | 还朝 | 北归途中历广州、韶州、赣州、江宁等地 | 简化直连，途经州县待补 | ev-north-return | songshi, dongpo-quanji |
| zhe-s1 | 苏辙 | 眉山 | 开封 | 嘉祐元年（1056） | 1056 | 应试 | 随父兄入京应试，与兄同榜进士 | 陆路，简化为直连 | ev-chushu | songshi |
| zhe-s2 | 苏辙 | 开封 | 眉山 | 1057 | 1057 | 丧葬 | 母卒，随父兄奔丧归蜀 | — | **ev-father-mourning** | songshi |
| zhe-s3 | 苏辙 | 眉山 | 江陵 | 1059 | 1059 | 游历 | 服除出蜀，沿长江水路东下 | 水路仅保留江陵节点 | ev-chushu | songshi, luanchengji |
| zhe-s4 | 苏辙 | 江陵 | 开封 | 1059 | 1060 | 应试 | 入京，嘉祐六年与兄同应制科 | — | ev-chushu | songshi |
| zhe-s5 | 苏辙 | 开封 | 眉山 | 治平三年（1066） | 1066 | 丧葬 | 父苏洵卒于京师，与兄扶丧归蜀 | — | ev-father-mourning | songshi |
| zhe-s6 | 苏辙 | 眉山 | 开封 | 熙宁二年（1069） | 1069 | 还朝 | 服除还朝，为制置三司条例司检详文字 | — | — | songshi, xuzizhitongjian |
| zhe-s7 | 苏辙 | 开封 | 陈州 | 熙宁三年（1070） | 1070 | 赴任 | 外补为陈州州学教授 | — | — | luanchengji |
| zhe-s8 | 苏辙 | 陈州 | 齐州 | 熙宁六年（1073） | 1073 | 赴任 | 改任齐州掌书记 | — | — | luanchengji |
| zhe-s9 | 苏辙 | 齐州 | 应天府 | 熙宁九年（1076） | 1076 | 赴任 | 签书应天府（南京）判官 | — | — | luanchengji |
| zhe-s10 | 苏辙 | 应天府 | 筠州 | 元丰三年（1080） | 1080 | 贬谪 | 上书乞纳在身官以赎兄，坐贬监筠州盐酒税 | — | ev-wutai | songshi, luanchengji |
| zhe-s11 | 苏辙 | 筠州 | 开封 | 元丰八年（1085） | 1085 | 还朝 | **移知歙州**，后还朝为右司谏（歙州未录入地点表） | — | ev-yuanyou | songshi, xuzizhitongjian |
| zhe-s12 | 苏辙 | 开封 | 汝州 | 绍圣元年（1094） | 1094 | 贬谪 | 落职出知汝州 | — | ev-shaosheng | songshi |
| zhe-s13 | 苏辙 | 汝州 | 循州 | 1097 | 1097 | 贬谪 | 连贬袁州、化州、雷州，终责授循州安置 | 简化直连，实际为多段递贬 | ev-shaosheng | songshi, luanchengji |
| zhe-s14 | 苏辙 | 循州 | 颍昌 | 元符三年（1100） | 1101 | 还朝 | 遇赦北归，居颍昌，自号颍滨遗老 | 简化直连，实际经鄂州、颍昌一路 | ev-north-return | songshi, luanchengji |

**时间字段统计（脚本核对）：**

- **45 段全部只有「年」精度**，`month` / `day` 一律为空 → **无法区分任命与到任**。
- **13 段缺 `eraName`（年号）**，仅有公元年。
- **3 段为跨年段**：`xun-s4`(1059→1060)、`shi-s4`(1059→1060)、`shi-s27`(1100→1101)、`zhe-s4`(1059→1060)、`zhe-s14`(1100→1101)——共 5 段，其余 40 段 `departure.year === arrival.year`。
- **出发地 = 目的地**：0 处。
- **到达年早于出发年**：0 处。

---

## 7. 历史事件逐条明细（7 条）

| id | 标题 | 起 | 讫 | 关联地点 | 关联人物 | workIds | sourceIds |
|---|---|---|---|---|---|---|---|
| ev-chushu | 三苏出蜀 | 嘉祐元年（1056） | 1060 | 眉山, 成都, 江陵, 开封 | 洵, 轼, 辙 | w-liuguolun | songshi, xuzizhitongjian, wangshuizhao |
| ev-father-mourning | 家族丧事与两次归蜀 | 1057 | 1069 | 眉山, 开封 | 洵, 轼, 辙 | — | songshi, xuzizhitongjian |
| ev-wutai | 乌台诗案 | 元丰二年（1079） | 1080 | 湖州, 开封, 黄州, 筠州 | 轼, 辙 | — | songshi, xuzizhitongjian, dongpo-quanji, wangshuizhao |
| ev-huangzhou | 黄州岁月 | 元丰三年（1080） | 元丰七年（1084） | 黄州 | 轼 | **仅 3 篇** | songshi, dongpo-quanji, wangshuizhao |
| ev-yuanyou | 元祐更化与三苏还朝 | 元丰八年（1085） | 1093 | 开封, 登州, 常州, 杭州, 颍州, 扬州 | 轼, 辙 | — | songshi, xuzizhitongjian |
| ev-shaosheng | 绍圣党禁与岭海远谪 | 绍圣元年（1094） | 1097 | 定州, 开封, 惠州, 汝州, 循州, 儋州 | 轼, 辙 | — | songshi, xuzizhitongjian, luanchengji |
| ev-north-return | 遇赦北归与终局 | 元符三年（1100） | 1112 | 儋州, 廉州, 常州, 循州, 颍昌 | 轼, 辙 | — | songshi, luanchengji |

**事件与行程段的年份对应（脚本抽查）：**

| 事件 | 事件区间 | 关联段出发年 |
|---|---|---|
| ev-chushu | 1056–1060 | 1056, 1059 ✓ |
| ev-father-mourning | 1057–1069 | 1057, 1066 ✓ |
| ev-wutai | 1079–1080 | 1079, 1080 ✓ |
| ev-huangzhou | 1080–1084 | 1080 ✓ |
| ev-yuanyou | 1085–1093 | 1085, 1089, 1091, 1092 ✓ |
| ev-shaosheng | 1094–1097 | **1093**, 1094, 1097 ⚠ |
| ev-north-return | 1100–1112 | 1100 ✓ |

⚠ `ev-shaosheng` 声明起点为绍圣元年（1094），但 `shi-s23`（出知定州）出发年为 **1093**（元祐八年）并被挂到该事件。这是**事件起点与关联段年份不一致**。

---

## 8. 作品逐条明细（18 条）

| id | 标题 | 作者 | 系年 | 系年标注 | placeId | eventId | lifeStageId | sourceIds |
|---|---|---|---|---|---|---|---|---|
| w-liuguolun | 《六国论》 | 苏洵 | 1056 | 约嘉祐年间 | 开封 | ev-chushu | xun-stage-capital | jiaoyouji |
| w-guanzhonglun | 《管仲论》 | 苏洵 | 1056 | 约嘉祐年间 | 开封 | — | xun-stage-capital | jiaoyouji |
| w-mianchi-huaijiu | 《和子由渑池怀旧》 | 苏轼 | 1061 | 嘉祐六年（1061） | 凤翔 | — | shi-stage-fengxiang | dongpo-quanji |
| w-wanghulou | 《六月二十七日望湖楼醉书》 | 苏轼 | 1072 | 熙宁五年（1072） | 杭州 | — | shi-stage-hangmi | dongpo-quanji |
| w-yinhu-shang | 《饮湖上初晴后雨》 | 苏轼 | 1073 | 熙宁六年（1073） | 杭州 | — | shi-stage-hangmi | dongpo-quanji |
| w-jiangchengzi | 《江城子·十年生死两茫茫》 | 苏轼 | 1075 | 熙宁八年（1075） | 密州 | — | shi-stage-hangmi | dongpo-quanji |
| w-mizhou-chulie | 《江城子·密州出猎》 | 苏轼 | 1075 | 熙宁八年（1075） | 密州 | — | shi-stage-hangmi | dongpo-quanji |
| w-shuidiaogetou | 《水调歌头·明月几时有》 | 苏轼 | 1076 | 熙宁九年（1076）中秋 | 密州 | — | shi-stage-hangmi | dongpo-quanji |
| w-huanxisha-zaohua | 《浣溪沙·簌簌衣巾落枣花》 | 苏轼 | 1078 | 元丰元年（1078） | 徐州 | — | shi-stage-hangmi | dongpo-quanji |
| w-dingfengbo | 《定风波·莫听穿林打叶声》 | 苏轼 | 1082 | 元丰五年（1082）三月 | 黄州 | ev-huangzhou | shi-stage-huangzhou | dongpo-quanji |
| w-niannujiao | 《念奴娇·赤壁怀古》 | 苏轼 | 1082 | 元丰五年（1082） | 黄州 | ev-huangzhou | shi-stage-huangzhou | dongpo-quanji |
| w-chibifu | 《前赤壁赋》 | 苏轼 | 1082 | 元丰五年（1082）七月 | 黄州 | ev-huangzhou | shi-stage-huangzhou | dongpo-quanji |
| w-houchibifu | 《后赤壁赋》 | 苏轼 | 1082 | 元丰五年（1082）十月 | 黄州 | ev-huangzhou | shi-stage-huangzhou | dongpo-quanji |
| w-busuanzi-huangzhou | 《卜算子·黄州定慧院寓居作》 | 苏轼 | 1082 | 元丰五年（1082） | 黄州 | ev-huangzhou | shi-stage-huangzhou | dongpo-quanji |
| w-shilizhi | 《食荔枝》 | 苏轼 | 1096 | 绍圣三年（1096） | 惠州 | ev-shaosheng | shi-stage-linghai | dongpo-quanji |
| w-duhai | 《六月二十日夜渡海》 | 苏轼 | 1100 | 元符三年（1100）六月渡琼州海峡 | 廉州 | ev-north-return | shi-stage-changzhou | dongpo-quanji |
| w-shang-hantaiwei-shu | 《上枢密韩太尉书》 | 苏辙 | 1057 | 嘉祐二年（1057） | 开封 | — | **（空）** | luanchengji |
| w-kuangzaiting-ji | 《黄州快哉亭记》 | 苏辙 | 1083 | 元丰六年（1083） | 筠州 | ev-huangzhou | zhe-stage-junzhou | luanchengji |

**统计**：
- 18 篇全部被至少一个地点引用；**其中 15 篇未挂到任何行程段**（仅 `w-shuidiaogetou`、`w-jiangchengzi`、`w-liuguolun` 挂了段）。
- `Work` 类型**没有** `dateBasis`（编年依据）字段，**没有** `placeCertainty` 字段 → 「凭什么系在这一年」与「创作地点有多确定」都无法在数据层表达。这是本次审计最重要的结构性缺陷之一（见 §9.11）。
- 全部 18 篇的摘句为**通行文本节录**，省略处以「……」标示，**未做逐字校勘**。

---

## 9. 已发现的具体问题（11 类）

### 9.1 【叙述与数据不符】事件 id 名实不符，且把两次不同丧事并为一个事件

`ev-father-mourning` 的 id 意为「父丧」，但其 `cause` 同时包含 **1057 年母程氏（苏洵之妻）卒** 与 **1066 年父苏洵卒** 两件事（[events.ts](file:///Users/jin/Desktop/资产/三苏/src/data/events.ts#L33-L52)）。

后果：1057 年三段奔丧行程 `xun-s2`、`shi-s2`、`zhe-s2` 的 `reason` 明确写「母程氏卒 / 母卒」，却全部挂在名为 **father-mourning** 的事件上。对苏洵而言，1057 年去世的是**妻子**；对轼、辙而言是**母亲**。三人在这一年都不是「父丧」。

**判定：事实本身（1057 年归蜀奔丧、1066 年扶丧归蜀）属通行史实，但数据结构名实不符，须拆分事件或改名。**

### 9.2 【叙述与数据不符】目的地字段与实际终点不一致

- `shi-s15`（[journeys.ts](file:///Users/jin/Desktop/资产/三苏/src/data/journeys.ts#L283-L296)）：`reason` 写「**量移汝州**」，但 `toPlaceId` 填的是 **江宁**。汝州是任命地，江宁只是途中所至。
- `shi-s16`：`reason` 写「途中上表乞居常州，**未至汝州**而定居常州」——等于同一行程中「汝州」这个目的地被隐去，而汝州在 26 个地点中确实存在（`ruzhou`），却未被这条段使用。
- `zhe-s11`（[journeys.ts](file:///Users/jin/Desktop/资产/三苏/src/data/journeys.ts#L617-L630)）：`reason` 写「**移知歙州**，后还朝」，但路线是 筠州 → 开封，**歙州根本没有录入地点表**。

**判定：这类段的「出发地—目的地」只反映了叙述的一个子集，未穷尽实际任职地。不得据此认为路线已证实。**

### 9.3 【叙述与数据不符】段把「召还」与「再出知」并入一条直线

`shi-s20`（[journeys.ts](file:///Users/jin/Desktop/资产/三苏/src/data/journeys.ts#L366-L379)）：绘制的路径是 **杭州 → 颍州**，但 `reason` 写「**召还为翰林学士承旨，复出知颍州**」。史实顺序是 杭州 →（汴京）→ 颍州，中间有一段完整的还朝经历被直线抹去。地图上因此显示为直达。

同类：`zhe-s11`（筠州→开封，但中间有移知歙州）、`shi-s24`（定州→惠州，中间有落职知英州）。

### 9.4 【方法性缺陷】全部 45 段只有「年」精度，无法区分任命日与到任日

脚本核对：**45 段中 `month` / `day` 全为空**。宋人赴任，任命与到任往往相隔数月（例如苏轼出为杭州通判在熙宁四年，而实际到任在同年十一月）。现有数据 `departure.year === arrival.year` 的段有 40 条，**把任命年直接当作了行程年**。

用户明确要求「不能把被任命的日期直接当作实际抵达日期」——**现有数据正是这样处理的**，必须在核验阶段逐条拆分。

### 9.5 【地图】现代经纬度冒充宋代位置，且无法记录坐标来源

26 条坐标全部是现代经纬度，`Place` 类型**没有** `coordSource` / `coordEra` 字段。地图上的点位因此是「今地定位」，不是「宋代州治定位」。开封一例最严重：宋汴京城已被黄河泛滥掩埋，今开封城与宋城不重合。

同时 `geography.ts` 自标 `schematic: true`（[geography.ts](file:///Users/jin/Desktop/资产/三苏/src/data/geography.ts#L3-L15)），明确声明海岸线、河流、山脉、路界均为示意。**据此不能证明符合真实北宋历史地理**——这正是老师提出的第一个问题。

### 9.6 【地图】地理底图混用了不同年代基准

- 黄河按 **1048 年**商胡埽决口后的「北流」格局绘制（`geography.ts` 文件头第 3 条）；
- **22 条路界轮廓（REGIONS）全部 `schematic: true`，未标任何年代**；
- 而人物行迹跨 **1009–1112**。

=> 同一张图上并存着至少三个时间基准，且没有任何一个被标注。此外 `REGION_LABELS` 的 12 条**完全没有 `schematic` 字段**（其余地理数据都有），属数据规范不一致。

### 9.7 【路线】33/45 段没有任何途经说明——「未标注 ≠ 已证实」

脚本核对：45 段中仅 **12 段**带 `routeNote`（`简化/直连/待补`），**其余 33 段完全没有途经说明**，包括 `shi-s9`、`shi-s24` 之外的全部长距离段。

这 33 段在地图上同样是两点直连，**同样未经证实**，只是因为「没有写」而看不出问题。用户要求「不能将推测出来的路线标为已证实路线」——**现状是：未标注的段看起来反而比标注了「简化直连」的段更像已证实路线**，这是视觉上的误导。

### 9.8 【结构】人生阶段存在时间断档

脚本核对（按生卒年逐年检查覆盖）：

| 人物 | 生卒 | 未覆盖年份 |
|---|---|---|
| 苏洵 | 1009–1066 | 无（完整覆盖） |
| **苏轼** | 1037–1101 | **1057–1060、1065–1070** |
| **苏辙** | 1039–1112 | **1057–1069** |

苏轼缺少 1057–1060（母丧居蜀）、1065–1070（还朝、父丧、服除）；苏辙缺 1057–1069 整整十三年，而 `zhe-s1`–`zhe-s6` 的行程正落在这段无阶段覆盖的区间内。后果：人物面板在这些年份的「人生阶段」显示为「—」。

### 9.9 【一致性】事件的 workIds 未随作品扩充同步

`huangzhou` 地点的 `workIds` 有 **5 篇**，而 `ev-huangzhou` 事件的 `workIds` **只有 3 篇**（[events.ts](file:///Users/jin/Desktop/资产/三苏/src/data/events.ts#L93) vs [places.ts](file:///Users/jin/Desktop/资产/三苏/src/data/places.ts#L192)），漏了 `w-houchibifu`、`w-busuanzi-huangzhou`。

同类：`w-liuguolun` 挂了 `eventId: ev-chushu`，而**同年、同地点、同体裁**的 `w-guanzhonglun` 没有挂事件。挂接标准不统一。

### 9.10 【史实存疑】系年有争议，但数据没有可标注「争议」的字段

- **`w-busuanzi-huangzhou`**（《卜算子·黄州定慧院寓居作》）传统上有 **元丰三年（1080）** 与 **元丰五年（1082）** 两说。数据填 **1082**，未标注存在分歧。这正是需要 `disputed` 状态的情形。
- **`w-duhai`**（《六月二十日夜渡海》）系于 1100 年六月渡琼州海峡，`placeId` 填 **廉州（合浦）**。渡海诗写于渡海途中/渡海之际，廉州是**登陆点**。把创作地点系于廉州属**推定**，不是确证。这条数据恰好印证了用户的要求：「不能因为作品与某座城市关系密切，就直接断定作品写于该城市」。
- **`w-liuguolun` / `w-guanzhonglun`** 系年标为「约嘉祐年间」并挂在开封。苏洵的《权书》《几策》诸篇（含《六国论》）传统上多系于**眉山闭户读书时期**（1040 年代），与「1056 年嘉祐年间在开封」不同。数据填 1056 属**通行说法之一**，但未标争议。
- **`ev-shaosheng`** 声明起点 1094 年，却关联了出发年为 **1093** 的 `shi-s23`（见 §7 ⚠）。

### 9.11 【结构】类型系统缺少记录核验结论所必需的字段

| 缺失项 | 现状 | 后果 |
|---|---|---|
| `DataStatus` 无 `disputed` | 只有 3 个值 | 有争议的史实（§9.10）无处安放 |
| `Place` 无 `coordSource` / `coordEra` | 无 | 坐标来源、对应年代无法记录 |
| `JourneySegment` 无结构化「路线可信度」 | 只有自由文本 `routeNote` | 无法以机器可读方式区分「端点已证实/中间未证实」 |
| `Work` 无 `dateBasis` / `placeCertainty` | 无 | 系年依据、创作地点确定性无法表达 |
| `Source` 无「是否已实际查阅」 | 只有 `grade` / `note` | 无法区分「知道这本书」与「读过这本书」 |
| 全库无 `evidence`（卷次/篇名/页） | 无 | 引用停留在书目级，不可复核（§4） |

> **注意：本轮不修改 `types/index.ts`。** 兼容性修改建议见 `verification-rules.md`。

---

## 10. 五类证据状态归类（对现有 114 条记录的判断）

| 状态 | 现有记录 | 说明 |
|---|---|---|
| **已核实事实** | **0 条** | 没有任何一条记录做到了「具体事实 ↔ 具体卷次/篇名」的对应 |
| **有来源但尚未核实的候选信息** | **114 条（全部）** | 都挂了 `sourceIds`，书目存在，但无卷次、无复核 |
| 推断 | — | 主要存在于 §9.2、§9.3、§9.10 三类（路线走向、创作地点） |
| 未知 | — | 全部 45 段的「途经州县」；全部 26 条坐标的出处 |
| **存在争议** | 至少 4 处 | `w-busuanzi-huangzhou` 系年、`w-duhai` 创作地、`w-liuguolun` 系年、`ev-shaosheng` 起点年 |

**「可核验性」分级（供下一阶段排序参考）：**

- **A 类·高可核验性**（有明确系年与自述，S 级别集可直接支撑）：黄州系列 5 篇（元丰五年有明确月日）、密州系列 3 篇、杭州 2 篇、徐州 1 篇。这类作品本身在《苏轼诗集》《苏轼文集》中有编年，**是最容易先做实的**。
- **B 类·中可核验性**（需靠编年史交叉）：45 段行程的**年份**（《续资治通鉴长编》《宋史》本传可查）、7 个事件的年份与结果。
- **C 类·低可核验性**（需专门历史地理考订）：所有地点的**宋代坐标**、所有行程段的**途经州县**、路界与水系底图。

---

## 11. 对老师两个问题的直接回答

**问题一：「程序绘制的地图不能证明符合真实北宋历史地理」**
——**同意，且现状确实无法证明。** 依据：`geography.ts` 自标 `schematic: true`（海岸线/河流/山脉/路界全部为示意）；路界无年代标注；黄河取 1048 年后格局而人物行迹跨 1009–1112；地点坐标全部是现代经纬度。这四点均已写进代码注释，但**并没有在界面上向观众说明**。

**问题二：「生平的准确性缺少逐条核验的证据」**
——**同意。** 依据：114 条记录 `verified` 为 0；89 次《宋史》引用无一处标卷次；全部 45 段只有年级精度，任命日被当作抵达日；5 处叙述与数据不符（§9.1–§9.3、§9.9）；至少 4 处系年或地点存在争议（§9.10）。

---

## 12. 下一阶段优先核验顺序建议

> 原则：**先核最容易被证伪、且对叙事最关键的**；先做「有自述/有明确纪年」的，后做「需历史地理专门考订」的。

1. **第一批（最优先）：黄州 5 篇 + 密州 3 篇 + 杭州 2 篇 + 徐州 1 篇的作品系年与创作地点。** 理由：这 11 篇在《苏轼诗集》《苏轼文集》中均有明确编年与自注，是**最容易做实的一批**，可作为「verified 到底意味着什么」的样板。
2. **第二批：7 个历史事件的年份、人物、结果。** 理由：《宋史》本传 + 《续资治通鉴长编》可逐条对应，工作量可控。
3. **第三批：45 段行程的年份与端点（先不碰途经州县）。** 按 §9.4 的要求，把每段的**任命年**与**到任年**拆开；把 §9.1–§9.3 的 5 处名实不符先改正。
4. **第四批：26 个地点的宋代州治位置。** 需要历史地图与地理志，难度最高，且直接影响地图替换方案（见 `map-replacement-plan.md`）。
5. **最后：底图本身。** 在第四批完成前不要动底图，否则坐标对不上。

**本轮不建议动的**：`types/index.ts`（`disputed` 等字段的加入应先出兼容性方案）、`geography.ts` 的全部坐标、任何 `verification` 字段的批量修改。

---

## 附：审计可复现性

审计基于以下确定性检查，均可重跑：

1. 将 `src/data/index.ts`、`src/data/geography.ts`、`src/utils/projection.ts` 用项目自带 esbuild 打包为 CJS；
2. 在 Node 20 中 `require` 后遍历导出对象，统计数量、外键、`sourceIds`、时间字段、`routeNote`、坐标范围；
3. 审计脚本不写入项目目录。

因此本报告中的**数字**（114、26、45、18、7、9、12/45、33/45、89 次等）均由程序导出，**可逐条复核**。而报告中的**史实判断**（如「《卜算子》系年有两说」）属推断，**尚未核验**，须在下一阶段落实为具体卷次后再定论。