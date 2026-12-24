/**
 * 生成 public 目录资源的访问路径。
 * 构建部署在 GitHub Pages 子路径（/san-su-xing-ji/）下时，运行时字符串
 * 不会像 import 那样被 Vite 自动改写，需要手动拼接 base。
 */
export function asset(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}
