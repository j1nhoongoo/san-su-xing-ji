import type { PersonId } from '../types';
import { asset } from '../utils/asset';

/**
 * 人物画像 —— **AI 生成的示意性肖像，不是三苏的历史画像**
 *
 * 这些图像由 AI 按「宋代工笔淡彩半身肖像」的统一风格生成，只用于界面上的
 * 头像位（左栏人物卡、信息面板、概览列表与地图上随年份移动的标记）。
 *
 * 它表达的是「此人是三苏之一」，不表达任何可考的容貌信息：
 * 本项目至今没有任何授权明确、可考可信的三苏画像，故这些图不作史料引用，
 * 也不得以任何方式冒充历史画像。日后取得可靠画像时，替换对应图片即可，
 * 数据层、地图层与面板均无需改动。
 *
 * 三人画像均已生成，风格统一。
 */
export const PORTRAITS: Partial<Record<PersonId, string>> = {
  'su-xun': asset('/portraits/su-xun.jpg'),
  'su-shi': asset('/portraits/su-shi.jpg'),
  'su-zhe': asset('/portraits/su-zhe.jpg'),
};

/** 取人物的头像图；无画像时返回 undefined，由调用方回落到示意剪影 */
export function portraitOf(personId: PersonId | undefined): string | undefined {
  return personId ? PORTRAITS[personId] : undefined;
}
