import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../server.js';

test('server serves direct catalog and product routes, assets and 404s', async () => {
  await new Promise(resolve=>app.listen(0,resolve));
  const base=`http://127.0.0.1:${app.address().port}`;
  try {
    for (const path of ['/','/25','/deals','/category/running','/shoe/canvas-low']) {
      const response=await fetch(base+path);
      assert.equal(response.status,200,path);
      assert.match(response.headers.get('content-type'),/text\/html/,path);
      assert.match(await response.text(),/ShoesUnder/,path);
    }
    const svg=await fetch(base+'/assets/shoe-01.svg');
    assert.equal(svg.status,200);
    assert.match(svg.headers.get('content-type'),/image\/svg\+xml/);
    assert.equal((await fetch(base+'/missing')).status,404);
    assert.equal((await fetch(base+'/../package.json')).status,404);
  } finally { await new Promise(resolve=>app.close(resolve)); }
});
