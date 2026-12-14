import test from 'node:test';
import assert from 'node:assert/strict';
import mesh from './mesh.js';
import { buildProject } from './engine.mjs';

for (const [shape,count] of [['rect',12],['circle',252]]) {
  test(shape + ' exports a closed mesh with consistent winding', () => {
    const model = mesh.solidMesh(shape,80,50,25);
    const stl = mesh.stlMesh(model);
    assert.equal(stl.match(/facet normal/g).length,count);
    assert.doesNotMatch(stl,/NaN|Infinity/);
    const edges = new Map();
    for (const triangle of model.triangles) {
      triangle.forEach((a,i) => {
        const b = triangle[(i+1)%3];
        const key = [String(a),String(b)].sort().join('|');
        const list = edges.get(key) || [];
        list.push(String(a));
        edges.set(key,list);
      });
    }
    for (const list of edges.values()) {
      assert.equal(list.length,2);
      assert.notEqual(list[0],list[1]);
    }
  });
}
test('rejects invalid dimensions', () => {
  for (const d of [0,-1,NaN,Infinity,10001])
    assert.throws(()=>mesh.solidMesh('rect',80,50,d),RangeError);
});
test('rejects invalid engine input before launching the host', async () => {
  await assert.rejects(buildProject({}), /aimodel/);
});
