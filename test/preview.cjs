const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
p.on('pageerror',e=>console.log(e));p.setDefaultTimeout(3000);
await p.goto(pathToFileURL('index.html').href);
await p.evaluate(()=>document.fonts.ready);
const snap=name=>p.screenshot({path:'/tmp/frieze-'+name+'.png',fullPage:true});
await snap('main');
const graph=name=>p.locator('#graph').screenshot({path:'/tmp/frieze-'+name+'.png'});
await p.click('[data-gen="0:2"]');await p.click('[data-gen="0:3"]');await graph('crossed');
await p.check('#rearrange');await graph('rearranged');
await p.click('[data-gen="0:1"]');await p.click('[data-gen="0:2"]');
await p.check('#rearrange');await graph('rearranged-v');
await p.click('[data-group="1"]');
await p.click('[data-action=sets]');await snap('sets');await p.click('[data-set="1"]');await snap('line1');
await p.click('[data-group="3"]');await p.click('[data-action=sets]');await p.click('[data-set="1"]');await snap('line3');
await p.click('[data-group="7"]');await p.click('[data-action=sets]');await p.click('[data-set="1"]');await snap('arcs');
await p.click('[data-group="1"]');await p.click('[data-action=reading]');await snap('reading');await p.click('[data-action=close]');
await p.click('[data-action=relations]');await p.click('[data-category=conjugation]');await snap('conjugation');
await graph('trace');
await p.click('[data-side="3"]');await graph('direct');
await p.click('[data-side="-1"]');
await p.click('[data-pick=by][data-value="1:2"]');await graph('glide');
await p.click('[data-pick=by][data-value="1:0"]');
await p.click('[data-pick=target][data-value="1:1"]');await snap('odd');
await p.click('[data-pick=target][data-value="0:3"]');await p.check('#hide-answer');await snap('question');
await p.click('[data-action=closeRelations]');
await p.click('[data-action=ideas]');await p.click('[data-idea=curtains]');await snap('curtains');
await p.setViewportSize({width:1012,height:800});

await p.screenshot({path:'/tmp/frieze-gallery.png',clip:{x:26,y:Math.round((await p.locator('#strip').boundingBox()).y-8),width:960,height:600}});
await p.setViewportSize({width:1280,height:800});
await p.click('[data-action=relations]');await snap('relations');
await p.click('[data-rel="8"]');await snap('mirror');
await p.click('[data-action=ideas]');await p.click('[data-idea=apart]');await snap('apart');
await p.click('[data-view=only]');await snap('only');
await p.click('[data-group="2"]');await snap('two');await p.click('[data-action=relations]');await snap('square');
await p.click('[data-group="4"]');await snap('four');
await p.locator('#strip').screenshot({path:'/tmp/frieze-moon-numbers.png'});
await p.uncheck('[data-opt=numbers]');await snap('moon');
await p.click('[data-motif=foot]');await snap('feet');
await p.click('[data-group="1"]');
await p.setViewportSize({width:390,height:844});await snap('mobile');await p.click('[data-action=relations]');await p.click('[data-category=conjugation]');await snap('mobile-conj');
await graph('mobile-trace');
}finally{await browser.close()}
})();
