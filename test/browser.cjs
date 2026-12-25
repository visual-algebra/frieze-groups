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
    const graphMarkup=()=>p.locator('#canvas .drawing').innerHTML();
    const boxPositions=()=>p.evaluate(()=>['0:0','0:1','0:2','0:3'].map(id=>{
      const el=document.querySelector('[data-node="'+id+'"] .hit');
      const {x,y}=el.getBoundingClientRect();
      return [x,y];
    }));
    async function custom(input){
      await action('add');await p.fill('#entry',input);await p.check('#replace');
      await click('.primary');
    }
    for(const file of ['index.html','dist/Frieze Groups.html']){
      await p.goto(pathToFileURL(file).href);await p.evaluate(()=>document.fonts.ready);
      assert.equal(await p.locator('#directory a').count(),7);
      assert.equal(await p.locator('#starters a').count(),6);
      for(const width of [320,390,840,900,1280]){
        await p.setViewportSize({width,height:800});
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Home overflow '+width);
      }
      for(const href of await p.locator('#landing a').evaluateAll(links=>links.map(a=>a.hash))){
        await click('a[href="'+href+'"]');
        await p.waitForSelector('#explorer');
        const groupNumber=href.startsWith('#frz')?href.slice(-1):href==='#adjacent'?'3':'1';
        assert.equal(await p.locator('#groups [aria-pressed=true]').getAttribute('data-group'),groupNumber);
        if(href==='#conjugation'||href==='#relation')assert(await p.isVisible('#relations'));
        await click('a[href="#home"]');
        await p.waitForSelector('#landing');
      }
      await click('a[href="#curtains"]');
      await p.waitForSelector("#summary");
      await summary(/Frz2.*Index 2/);
      await p.goBack();
      await p.waitForSelector('#landing');
      await p.goForward();
      await p.waitForSelector('#summary');
      await summary(/Frz2.*Index 2/);
      await click('a[href="#home"]');
      await click('a[href="#frz1"]');
      assert(await p.isChecked('[data-opt=numbers]'));
      const centerNumbers=()=>p.locator('#strip .motif-number').evaluateAll(labels=>
        labels.filter(label=>Math.abs(+label.getAttribute('x')-label.ownerSVGElement.viewBox.baseVal.width/2)<1)
          .map(label=>label.textContent));
      for(let n=1;n<=7;n++){
        await move('1:0');
        assert.deepEqual(await centerNumbers(),['−'+n,'−'+n]);
      }
      await move('-1:0');
      assert.deepEqual(await centerNumbers(),['−6','−6']);
      await action('reset');
      assert.deepEqual(await centerNumbers(),['0','0']);
      await summary(/IUC: p2mm/);
      assert(await p.isHidden('#arrange'));
      await click('[data-gen="0:2"]');await click('[data-gen="0:3"]');
      assert(await p.isVisible('#rearrange'));
      await move('0:3');await state(/r$/);
      const [id,h,v,r]=await boxPositions();
      await p.check('#rearrange');await state(/r$/);
      assert.deepEqual(await boxPositions(),[id,h,r,v]);
      await p.uncheck('#rearrange');
      assert.deepEqual(await boxPositions(),[id,h,v,r]);
      await click('[data-gen="0:1"]');assert(await p.isHidden('#arrange'));
      await click('[data-gen="0:2"]');await p.check('#rearrange');
      assert.deepEqual(await boxPositions(),[id,r,v,h]);
      await action('restore');assert(await p.isHidden('#arrange'));
      assert.equal(await p.locator('#groups .iuc').count(),7);
      await p.uncheck('[data-opt=numbers]');
      assert.equal(await p.locator('#strip .motif-number').count(),0);
      for(let i=1;i<=7;i++){
        await group(i);
        await summary(new RegExp('Frz'+i+'.*Index 1'));
        await click('#board button');await action('undo');await state(/1$/);
        await action('relations');
        const count=await p.locator('[data-rel]').count();
        assert(count>0);
        for(let j=1;j<=count;j++){
          await click('[data-rel="'+j+'"]');
          assert(!(await txt('.conclusion')).includes('≠'));
        }
        await click('[data-category=conjugation]');
        assert.equal(await p.locator('.diagram .tile').count(),4);
        assert.equal(await p.locator('.tile .reference[data-axis="0"]').count(),4);
        assert.equal(await p.locator('#strip .motif-number').count(),0);
        assert(await p.locator('.diagram .motif-number').count()>0);
        await action('both');
        assert.equal(await txt('.conclusion'),' = ');
      }
      await group(1);
      assert.equal(await p.locator('[data-action=curtains]').count(),0);
      assert.equal(await p.locator('#strip .zoom button').first().getAttribute('data-zoom'),'in');
      await action('relations');
      const columns=async selector=>p.locator(selector+' .motif-number').evaluateAll(items=>items.filter(el=>+el.getAttribute('y')<74&&+el.getAttribute('x')>0&&+el.getAttribute('x')<236).sort((x,y)=>+x.getAttribute('x')-y.getAttribute('x')).map(el=>el.textContent));
      for(const [key,values] of [['0:0',['−1','0','1']],['0:1',['1','0','−1']],['1:1',['2','1','0']]])
        assert.deepEqual(await columns('[data-point="'+key+'"]'),values);
      await click('[data-category=conjugation]');
      const long=()=>txt('[data-play="0"]'),short=()=>txt('[data-play="1"]');
      assert.equal(await short(),'h−2');
      assert.match(await txt('.general-rule'),/i−2k/);
      assert.equal(await p.locator('.tile .reference[data-axis="-2"]').count(),2);
      assert.equal(await p.locator('.tile [fill="#91bcff"]').count(),4);
      assert.equal(await p.locator('#paths [data-side]').count(),5);
      assert.equal(await p.locator('.path-edge').count(),4);
      assert.equal(await p.locator('.direct-path').count(),1);
      assert.equal(await p.locator('[data-node="0:0"]').evaluate(n=>n.parentNode.getAttribute('opacity')),'1');
      assert.equal(await p.locator('[data-node="0:2"]').evaluate(n=>n.parentNode.getAttribute('opacity')),'0.28');
      for(const side of [0,1,2,3]){
        await click('[data-side="'+side+'"]');
        assert.equal(await p.locator('.path-edge').count(),1);
        assert.equal(await p.locator('.direct-path').count(),side===3?1:0);
      }
      await click('[data-side="-1"]');
      assert.deepEqual(await p.locator('.path-edge').evaluateAll(es=>es.map(e=>e.dataset.edge)),
        ['0:0/1:0','1:0/-1:1','-2:1/-1:1','0:0/-2:1']);
      assert.deepEqual(await p.locator('.diagram .arrow-tag').allTextContents(),['t','h0','t','h−2']);
      assert.equal(await p.locator('.diagram > path[stroke-dasharray]').count(),1);
      const before=await graphMarkup();
      await action('both');await state(/h−2/);
      assert.equal(await graphMarkup(),before);
      await p.check('#hide-answer');assert.equal(await short(),'h?');
      assert.equal(await p.locator('[data-side="3"],.direct-path').count(),0);
      assert.equal(await txt('[data-node="-2:1"] .node-label'),'?');
      await state(/h\?/);
      assert.equal(await p.locator('.general-rule,.tile .reference[data-axis="-2"]').count(),0);
      await p.uncheck('#hide-answer');
      await click('[data-gen="0:1"]');await click('[data-view=only]');assert(await p.isDisabled('[data-side="1"]'));
      assert(await p.isDisabled('[data-side="3"]'));assert.equal(await p.locator('.direct-path').count(),0);
      await action('restore');assert.equal(await p.locator('.direct-path').count(),1);
      await p.fill('[data-field=target] input','h_3');await p.press('[data-field=target] input','Enter');
      assert.equal(await short(),'h1');
      await p.fill('[data-field=by] input','t^3');await click('[data-field=by] button');
      assert.equal(await short(),'h−3');
      await click('[data-pick=by][data-value="1:0"]');
      await click('[data-pick=target][data-value="1:1"]');assert.equal(await short(),'h−1');
      assert.equal(await p.locator('.tile [fill="#91bcff"]').count(),8);
      await click('[data-pick=target][data-value="0:3"]');assert.equal(await short(),'r−2');
      await click('[data-pick=by][data-value="-2:0"]');assert.equal(await short(),'r4');
      await click('[data-category=basic]');await click('[data-rel="3"]');
      assert(await p.isHidden('#paths'));assert.equal(await p.locator('.path-edge').count(),0);
      assert.match((await long()).replace(/\s/g,''),/tht/);
      assert.equal(await short(),'h');
      await action('closeRelations');
      await p.check('[data-opt=numbers]');
      await action('display');await p.uncheck('[data-opt=reveal]');await action('close');
      await action('sets');assert.doesNotMatch(await txt('[data-set="1"]'),/Index/);
      await action('close');await action('reveal');
      await group(3);await action('sets');await click('[data-set="1"]');
      // Read one rendered frame, since resizing the graph replaces its SVG.
      const positions=await p.evaluate(()=>['0:0','0:1','1:0'].map(id=>
        document.querySelector('[data-node="'+id+'"] circle.hit').getBoundingClientRect().x));
      assert(positions[0]<positions[1]&&positions[1]<positions[2],JSON.stringify(positions));
      assert.equal(await p.locator('.node-label.reduced').first().isVisible(),true);
      await click('[data-pair="0"]');await state(/t$/);
      await click('[data-pair="1"]');await state(/t−1$/);
      await click('[data-node="1:0"]');await state(/t$/);
      await action('sets');await click('[data-set="0"]');assert(await p.isHidden('#products'));
      await group(7);await action('sets');await click('[data-set="1"]');await summary(/Frz7.*IUC: p111.*Index 1/);
      assert(await p.locator('#strip .motif-number').evaluateAll(ns=>ns.length>0&&ns.every(n=>getComputedStyle(n).stroke==='none')));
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
      assert.equal(await p.locator('#summary .iuc').count(),0);
      await click('[data-gen="0:2"]');await summary(/Order 2/);
      await click('[data-gen="1:2"]');await summary(/Frz2.*Index 2.*Period t2/);
      await click('#cosets');
      const colors=await p.locator('#canvas circle.hit').evaluateAll(els=>new Set(els.map(e=>e.getAttribute('fill'))).size);
      assert.equal(colors,3);
      await action('pattern');assert.equal(await p.locator('#strip [data-move="1:1"]').count(),0);
      await move('1:2');await state(/g1/);await action('pattern');
      await custom('h_0,h_1');await summary(/Frz3.*Index 2/);
      await custom('h_0 h_2');await summary(/Frz3.*Index 4/);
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
      await click('[data-category=conjugation]');assert.equal(await short(),'h2');
      assert.equal(await p.locator('[data-node="1:1"] circle').getAttribute('stroke'),'#8b34c6');
      assert.match(await txt('.general-rule'),/i\+2k/);
      await action('both');await state(/h2/);
      await group(2);await custom('t');assert.match(await txt('#error'),/outside/);await action('close');
      await action('expand');await p.keyboard.press('Escape');
      await group(1);await action('ideas');await click('[data-idea=curtains]');await summary(/Frz2.*Index 2/);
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
    await action('relations');await click('[data-category=conjugation]');
    const staticGraph=await graphMarkup(),stripAtStart=await p.locator('#strip .drawing').innerHTML();
    await action('both');
    await p.waitForFunction(()=>document.querySelector('#strip g[transform^="translate"][pointer-events="none"]'));
    assert.notEqual(await p.locator('#strip .drawing').innerHTML(),stripAtStart);
    assert.equal(await graphMarkup(),staticGraph);
    await p.waitForFunction(()=>document.querySelector('#state').textContent.endsWith('h2'));
    assert.equal(await graphMarkup(),staticGraph);
    assert.deepEqual(errors,[]);
    console.log('Animation queue passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
