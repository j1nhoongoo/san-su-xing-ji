// Offline cartographic preprocessing. Requires pngjs. Run from project root.
// Keep the CCTS grey core and remove the orange casing only adjacent to the sea.
const fs = require('node:fs');
const {PNG} = require('pngjs');
const root = 'public/sinica';
for (const z of [6,7,8]) {
  const scale = 2 ** z;
  const west = Math.floor((91.8+180)/360*scale);
  const north = Math.floor((1-Math.asinh(Math.tan(41.5*Math.PI/180))/Math.PI)/2*scale);
  const tiles = new Map();
  for(const name of fs.readdirSync(root+'/mosaic/'+z).filter(n=>n.endsWith('.png'))) {
    const [a,b]=name.slice(0,-4).split('_').map(Number);
    const im=PNG.sync.read(fs.readFileSync(root+'/mosaic/'+z+'/'+name));
    tiles.set(a+','+b,{im,name,x0:a*2560,y0:b*2560});
  }
  // Work in global pixel coordinates, so bays crossing a mosaic seam stay connected.
  const stride = 256*scale;
  const offsets = [-stride, -1, 1, stride];
  const around = [...offsets,-stride-1,-stride+1,stride-1,stride+1];
  const orange = new Set(), coast = new Set(), water = new Set();
  function pixel(id) {
    const x=id%stride, y=Math.floor(id/stride);
    const t=tiles.get(Math.floor(x/2560)+','+Math.floor(y/2560));
    if (!t || x-t.x0>=t.im.width || y-t.y0>=t.im.height) return;
    return {t,p:4*((y-t.y0)*t.im.width+x-t.x0)};
  }
  for(const {im,x0,y0} of tiles.values()) {
    const {width,height,data}=im;
    for(let y=0;y<height;y++){
      const lat=Math.atan(Math.sinh(Math.PI*(1-2*(north+(y+y0)/256)/scale)))*180/Math.PI;
      if(lat<17.6||lat>41) continue;
      for(let x=0;x<width;x++){
        const p=4*(y*width+x);
        if(!data[p+3]||data[p]!==230||data[p+1]!==152||data[p+2]!==0) continue;
        const lon=(west+(x0+x)/256)/scale*360-180;
        if(lon<108.15||lon>124.36||(lat<26&&lon>122.1)) continue;
        orange.add((y+y0)*stride+x+x0);
      }
    }
  }
  // Only connected casing touching both water and linework qualifies.
  // Diagonals join a casing but do not allow water through a one-pixel line.
  for(const seed of orange){
    const group=[seed], exterior=[];
    orange.delete(seed);
    let hasCore=false;
    for(const id of group){
      for(const d of around){
        if(orange.delete(id+d)) group.push(id+d);
        const q=pixel(id+d);
        if(!q) continue;
        const {t,p}=q, data=t.im.data;
        if(!data[p+3] && offsets.includes(d)) exterior.push(id);
        if(data[p]===156&&data[p+1]===156&&data[p+2]===156) hasCore=true;
      }
    }
    if(!hasCore || !exterior.length) continue;
    for(const id of group) coast.add(id);
    for(const id of exterior) water.add(id);
  }
  for(const id of water){
    for(const d of offsets) if(coast.has(id+d)) water.add(id+d);
  }
  // Inland administrative boundaries use the same orange. Restrict the
  // land side to the width of the printed casing, measured from the newly
  // connected channels, not from the original transparent pixels.
  const rim=[];
  for(let dy=-4;dy<=4;dy++) for(let dx=-4;dx<=4;dx++){
    if(dx*dx+dy*dy<=16) rim.push(dy*stride+dx);
  }
  const residual = new Set();
  for(const id of coast) if(!water.has(id) && !rim.some(d=>water.has(id+d))) residual.add(id);
  // Short isolated fragments behind the rim are trapped in coves. Exclude
  // continuing inland border networks and leave their original colours intact.
  for(const seed of residual){
    const group=[seed];
    residual.delete(seed);
    for(const id of group) for(const d of around) if(residual.delete(id+d)) group.push(id+d);
    if(group.length>512) for(const id of group) coast.delete(id);
  }
  for(const id of coast){
    const {t,p}=pixel(id);
    if(water.has(id)) t.im.data[p+3]=0;
    else t.im.data.set([250,235,200,255],p);
    t.changed=(t.changed||0)+1;
  }
  for(const {im,name,changed} of tiles.values()){
    if(!changed) continue;
    const dir=root+'/fine-coast/'+z;
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(dir+'/'+name,PNG.sync.write(im));
    console.log(z,name,changed);
  }
}
