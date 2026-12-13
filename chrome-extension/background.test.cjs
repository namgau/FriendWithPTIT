const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function setup(existing=false){let click;const calls=[];const stored=existing?{fwpWindowId:7}:{};const chrome={action:{onClicked:{addListener(fn){click=fn;}}},storage:{session:{async get(){return stored;},async set(data){Object.assign(stored,data);}}},windows:{async get(id){calls.push(['get',id]);if(existing==='closed')throw new Error('No window');return {id};},async update(id,info){calls.push(['focus',id,info]);},async create(info){calls.push(['create',info]);await new Promise(resolve=>setImmediate(resolve));return {id:9};}}};vm.runInNewContext(fs.readFileSync(__dirname+'/background.js','utf8'),{chrome,console});return {click,calls,stored};}
test('click opens the real web app in a separate window',async()=>{const app=setup();await app.click();assert.equal(app.calls[0][0],'create');assert.equal(app.calls[0][1].url,'https://app.thangtechno.id.vn/app/');assert.equal(app.calls[0][1].type,'popup');assert.equal(app.stored.fwpWindowId,9);});
test('existing app window is focused instead of duplicated',async()=>{const app=setup(true);await app.click();assert.deepEqual(app.calls.map(c=>c[0]),['get','focus']);});
test('closed window is recreated and rapid double-clicks do not duplicate windows',async()=>{const app=setup('closed');await Promise.all([app.click(),app.click()]);assert.equal(app.calls.filter(c=>c[0]==='create').length,1);});
