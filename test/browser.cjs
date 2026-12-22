const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const p=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    p.setDefaultTimeout(3500);
    const click=s=>p.locator(s).first().click();
    const action=a=>click('[data-action="'+a+'"]');
    const move=s=>click('#board [data-move="'+s+'"]');
    const group=i=>click('[data-group="'+i+'"]');
    const txt=s=>p.locator(s).textContent();
    const state=async re=>assert.match(await txt('#state'),re);
    const summary=async re=>assert.match(await txt('#summary'),re);
    async function custom(input){
      await action('add');await p.fill('#entry',input);await p.check('#replace');
      await click('.primary');
    }
    for(const file of ['index.html','dist/Frieze Groups.html']){
      await p.goto(pathToFileURL(file).href);await p.evaluate(()=>document.fonts.ready);
      for(let i=1;i<=7;i++){
        await group(i);
        await summary(new RegExp('Fri'+i+'.*Index 1'));
        await click('#board button');await action('undo');await state(/1$/);
        await action('relations');
        const count=await p.locator('[data-rel]').count();
        assert(count>0);
        for(let j=1;j<=count;j++){
          await click('[data-rel="'+j+'"]');
          assert(!(await txt('.conclusion')).includes('≠'));
        }
      }
      await group(1);
      assert.equal(await p.locator('[data-action=curtains]').count(),0);
      assert.equal(await p.locator('#strip .zoom button').first().getAttribute('data-zoom'),'in');
      await action('relations');
      const columns=async selector=>p.locator(selector+' .motif-number').evaluateAll(items=>items.filter(el=>+el.getAttribute('y')<74&&+el.getAttribute('x')>0&&+el.getAttribute('x')<236).sort((x,y)=>+x.getAttribute('x')-y.getAttribute('x')).map(el=>el.textContent));
      for(const [key,values] of [['0:0',['−1','0','1']],['0:1',['1','0','−1']],['1:1',['2','1','0']]])
        assert.deepEqual(await columns('[data-point="'+key+'"]'),values);
      await action('closeRelations');
      await action('display');await p.check('[data-opt=numbers]');await action('close');
      await group(3);assert(await p.locator('#strip .motif-number').evaluateAll(els=>els.length>0&&els.every(el=>+el.getAttribute('y')<80)));
      await group(1);
      await move('1:0');await move('0:1');await state(/h−1/);
      await action('compare');await move('0:1');await move('-1:0');
      assert.match(await txt('#calculation'),/Same endpoint/);
      assert.match(await txt('.conclusion'),/=/);
      await action('compare');await action('reset');
      await click('[data-node="1:3"]');await state(/r1/);
      await action('reset');await click('#strip [data-move="2:1"] text');await state(/h2/);
      await click('[data-gen="1:0"]');await summary(/Order 4.*V4.*Index ∞/);
      await click('[data-gen="0:2"]');await summary(/Order 2/);
      await click('[data-gen="1:2"]');await summary(/Fri2.*Index 2.*Period t2/);
      await click('#cosets');
      const colors=await p.locator('#canvas circle.hit').evaluateAll(els=>new Set(els.map(e=>e.getAttribute('fill'))).size);
      assert.equal(colors,3);
      await action('pattern');assert.equal(await p.locator('#strip [data-move="1:1"]').count(),0);
      await move('1:2');await state(/g1/);await action('pattern');
      await custom('h_0,h_1');await summary(/Fri3.*Index 2/);
      await custom('h_0 h_2');await summary(/Fri3.*Index 4/);
      await click('[data-view=only]');
      await move('0:1');await move('2:1');await state(/t2/);
      await click('[data-motif=foot]');await action('display');
      await p.selectOption('[data-opt=steps]','true');
      await p.selectOption('[data-opt=words]','true');await action('close');
      await action('reading');await click('[data-reading=rtl]');await state(/t2/);
      assert.match(await txt('#order'),/Right to left/);
      await click('[data-node="0:0"]');await state(/1$/);
      await group(1);await action('relations');await click('[data-rel="8"]');
      await p.fill('#index','-2');await p.locator('#index').press('Tab');
      await action('both');await state(/h−1/);
      await group(2);await custom('t');assert.match(await txt('#error'),/outside/);await action('close');
      await action('expand');await p.keyboard.press('Escape');
      await group(1);await action('ideas');await click('[data-idea=curtains]');await summary(/Fri2.*Index 2/);
      for(const width of [320,390,720,980,1200]){
        await p.setViewportSize({width,height:800});
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
      }
      await p.setViewportSize({width:1280,height:800});
      assert.deepEqual(errors,[]);
      console.log('Passed',file);
    }
    await p.emulateMedia({reducedMotion:'no-preference'});
    await group(1);await move('1:0');await move('0:1');
    await p.waitForFunction(()=>document.querySelector('#state').textContent.endsWith('h−1'));
    await action('reset');await state(/1$/);
    assert.deepEqual(errors,[]);
    console.log('Animation queue passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
