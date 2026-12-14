'use strict';
const number = value => Number(value.toPrecision(12));

function solidMesh(shape, width, height, depth) {
  if (shape === 'circle') height = width;
  if (!['circle','rect'].includes(shape) ||
      ![width,height,depth].every(x => Number.isFinite(x) && x >= 0.01 && x <= 10000))
    throw new RangeError('Expected rect or circle and dimensions from 0.01 to 10000 mm');
  const points = shape === 'circle' ? Array.from({ length:64 }, (_, i) => [width * Math.cos(i * Math.PI / 32) / 2, width * Math.sin(i * Math.PI / 32) / 2]) : [[-width/2,-height/2],[width/2,-height/2],[width/2,height/2],[-width/2,height/2]];
  const bottom = points.map(([x,y]) => [x,y,0]), top = points.map(([x,y]) => [x,y,depth]);
  const triangles = [];
  for (let i = 1; i < points.length - 1; i++) {
    triangles.push([top[0],top[i],top[i+1]], [bottom[0],bottom[i+1],bottom[i]]);
  }
  const surfaces = [{ face:bottom.slice().reverse(), shade:'#547480' }, { face:top, shade:'#9bdfd3' }];
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    triangles.push([bottom[i],bottom[j],top[j]], [bottom[i],top[j],top[i]]);
    surfaces.push({ face:[bottom[i],bottom[j],top[j],top[i]], shade:i % 2 ? '#459488' : '#60b1a5' });
  }
  return { triangles, surfaces, size:Math.max(width, height, depth) };
}
function stlMesh(mesh) {
  const vector = (a,b) => a.map((value,i) => value-b[i]);
  return ['solid cad_model', ...mesh.triangles.map(([a,b,c]) => {
    const [u,v] = [vector(b,a), vector(c,a)];
    const normal = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    const magnitude = Math.hypot(...normal);
    return `facet normal ${normal.map(value => number(value/magnitude)).join(' ')}\n  outer loop\n${[a,b,c].map(point => `    vertex ${point.map(number).join(' ')}`).join('\n')}\n  endloop\nendfacet`;
  }), 'endsolid cad_model', ''].join('\n');
}

if (typeof module !== 'undefined') module.exports = {solidMesh, stlMesh};
