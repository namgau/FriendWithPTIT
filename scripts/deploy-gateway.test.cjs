const test=require('node:test');
const assert=require('node:assert/strict');
const {createGateway}=require('./deploy-gateway.cjs');
test('web assets, extension package and API proxy coexist without exposing source files',async t=>{
  const server=createGateway();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base=`http://127.0.0.1:${server.address().port}`;
  const html=await fetch(base+'/app/');assert.equal(html.status,200);assert.match(html.headers.get('content-security-policy'),/script-src 'self'/);assert.match(await html.text(),/app\.js/);
  const module=await fetch(base+'/app/app.js');assert.equal(module.status,200);assert.match(module.headers.get('content-type'),/javascript/);
  assert.equal((await fetch(base+'/app/README.md')).status,404);
  assert.equal((await fetch(base+'/app/.env')).status,404);
  const zip=await fetch(base+'/download/FriendWithPTIT-Chrome.zip');assert.equal(zip.status,200);assert.equal(Buffer.from(await zip.arrayBuffer()).subarray(0,2).toString(),'PK');
  const icon=await fetch(base+'/app/icons/icon-128.png');const bytes=Buffer.from(await icon.arrayBuffer());assert.equal(bytes.readUInt32BE(16),128);
  const health=await (await fetch(base+'/healthz')).json();assert.equal(health.status,'ok');
  assert.equal((await fetch(base+'/ai/v1/models/m1/activate/evil',{method:'POST'})).status,404);
});
