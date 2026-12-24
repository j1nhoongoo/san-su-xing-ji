import type { HistoricalDate, SourceGrade } from '../types';

/** 把历史日期格式化为展示文本 */
export function formatDate(d?: HistoricalDate): string {
  if (!d) return '年代待考';
  if (d.label) return d.label;
  const parts: string[] = [];
  if (d.eraName && d.eraYear) parts.push(`${d.eraName}${eraYearToChinese(d.eraYear)}年`);
  if (d.month) parts.push(`${d.month}月`);
  if (d.day) parts.push(`${d.day}日`);
  const gregorian = `${d.year}年`;
  return parts.length ? `${parts.join('')}（${gregorian}）` : gregorian;
}

/** 仅取年份，用于时间轴计算 */
export function yearOf(d?: HistoricalDate): number | undefined {
  return d?.year;
}

export function rangeLabel(start?: HistoricalDate, end?: HistoricalDate): string {
  if (!start && !end) return '年代待考';
  if (start && end) {
    if (start.year === end.year) return `${start.year}年`;
    return `${start.year}—${end.year}年`;
  }
  return formatDate(start ?? end);
}

const CHINESE_DIGITS = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** 阿拉伯数字 → 汉字（1-99 以内足够年号纪年使用） */
export function eraYearToChinese(n: number): string {
  if (n <= 0) return String(n);
  if (n < 10) return CHINESE_DIGITS[n];
  if (n < 20) return n === 10 ? '十' : `十${CHINESE_DIGITS[n % 10]}`;
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return `${CHINESE_DIGITS[tens]}十${ones ? CHINESE_DIGITS[ones] : ''}`;
}

const GRADE_LABEL: Record<SourceGrade, string> = {
  S: 'S 级 · 正史 / 原始文献',
  A: 'A 级 · 学术研究',
  B: 'B 级 · 官方文化机构 / 地方志',
  C: 'C 级 · 百科 / 网络资料（仅作线索）',
};

export function gradeLabel(grade: SourceGrade): string {
  return GRADE_LABEL[grade];
}

/** 数据核验状态的中文标签 */
export function dataStatusLabel(status: string): string {
  switch (status) {
    case 'verified':
      return '已核验';
    case 'needs-verification':
      return '待核验';
    default:
      return '占位示例';
  }
}