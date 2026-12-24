import { MAP_BOUNDS, project } from '../utils/projection';

/** ad1111 官方元数据范围；默认总览和原有投影坐标保持不变。
 * https://gis.sinica.edu.tw/showwmts/index.php?s=ccts&l=ad1111
 */
export const SINICA_BOUNDS = { lonMin:65.266, lonMax:145.437, latMin:16.957, latMax:59.376 };
export const LOCAL_BOUNDS = MAP_BOUNDS;
export const SINICA_TILE_URL = 'https://gis.sinica.edu.tw/ccts/file-exists.php?img=ad1111-png';
const nw = project(SINICA_BOUNDS.lonMin, SINICA_BOUNDS.latMax);
const se = project(SINICA_BOUNDS.lonMax, SINICA_BOUNDS.latMin);
export const PAN_BOUNDS = {left:nw.x, top:nw.y, right:se.x, bottom:se.y};

export function tileCoverage(bounds:typeof SINICA_BOUNDS,z:number) {
  const n=2**z;
  const x=(lon:number)=>(lon+180)/360;
  const y=(lat:number)=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2;};
  return {n,cMin:Math.floor(x(bounds.lonMin)*n),cMax:Math.floor(x(bounds.lonMax)*n),rMin:Math.floor(y(bounds.latMax)*n),rMax:Math.floor(y(bounds.latMin)*n)};
}
