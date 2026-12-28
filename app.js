(()=>{
  'use strict';
  // Use the same fixed content as the example chooser.
  const exampleNote=document.getElementById('va-example');
  function showExample(title,description){
    exampleNote.hidden=!title;
    exampleNote.firstElementChild.innerHTML=title?'<strong>'+title+'</strong> '+description:'';
  }
  exampleNote.querySelector('button').addEventListener('click',event=>{
    event.stopPropagation();
    showExample();
  });
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const {E,one,eq,key,decode,t,h,v,r,g,mul,inv,product,subgroup,groups,iuc,defaults,choices,parse,path}=Frieze;
  const {col,math,letters,label,ink,word,frz,abstract,presentation,strip,graph,describe}=Draw;
  const modal=$('#dialog'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const narrow=matchMedia('(max-width: 720px)');
  const opts={numbers:true,shade:true,track:true,axes:true,centers:true,period:false,all:false,motif:'book',
    words:false,rtl:false,steps:false,reveal:true};
  const S={opts,graph:{zoom:1,pan:0},strip:{zoom:1,pan:0}};
  const pressed=b=>'aria-pressed="'+!!b+'"';
  const name=n=>math(frz(n))+' <span class="iuc">'+iuc[n]+'</span>';
  const action=(a,text,ic='')=>'<button data-action="'+a+'">'+(ic?icon(ic,16):'')+text+'</button>';
  const genInk=a=>Draw.generatorInk(S,a);
  const format=arr=>word(arr,opts.rtl,S.line?genInk:ink);
  const zoomTools=target=>'<div class="zoom" data-target="'+target+'">'+
    '<button data-zoom="in" title="Zoom in" aria-label="Zoom in">+</button>'+
    '<button data-zoom="home" aria-label="Recenter" title="Recenter">'+icon('home',15)+'</button>'+
    '<button data-zoom="out" title="Zoom out" aria-label="Zoom out">−</button></div>';
  $$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon,el.dataset.icon==='chevron'?14:18));
  for(const [id,target] of [['strip','strip'],['canvas','graph']])$('#'+id).innerHTML='<div class="drawing"></div>'+zoomTools(target);
  let version=0,queue=[],busy=false,frame=null;
  function stop(){
    version++;queue=[];busy=false;frame=null;
  }
  function home(){
    stop();S.moves=[];S.last=null;S.current=one;S.graph.pan=0;
    S.strip.pan=S.pattern?(S.H.X?.n||0)/2:0;
  }
  function select(n,gens=defaults[n]){
    home();
    S.strip.pan=0;
    const {targets,by}=Frieze.conjugationChoices(groups[n]);
    Object.assign(S,{n,A:groups[n],H:subgroup(gens),choices:[...choices[n]],view:'ambient',
      target:targets[0],by:by[0],hideAnswer:false,rearrange:false,side:-1,
      pattern:false,cosets:false,saved:null,relation:null,index:0,step:0});
    S.line=Frieze.alternatingLine(S.H);
    for(const a of gens)if(!S.choices.some(b=>eq(a,b)))S.choices.push(a);
    render();
  }
  function changeGens(gens){
    S.pattern=false;home();S.saved=null;
    if(!isConjugation())S.relation=null;
    S.rearrange=false;S.side=-1;S.step=0;S.H=subgroup(gens);
    S.line=Frieze.alternatingLine(S.H);
    if(S.H.indexIn(S.A)===1)S.cosets=false;
    render();
  }
  function graphCenter(a){
    const {P,dx,coordinate}=Draw.layout(S);
    if(!P.has(a))return S.graph.pan;
    const k=coordinate(a),bounds=$('#canvas').clientWidth/(2*dx)-.65;
    return !isConjugation()&&Math.abs(k-S.graph.pan)>Math.max(0,bounds)?k:S.graph.pan;
  }
  function fitGraph(){
    S.graph.pan=graphCenter(S.current);
  }
  function scenes(anim=frame,playing=false){
    for(const [id,draw] of [['strip',strip],['canvas',graph]]){
      if(playing&&id==='canvas'&&S.trace)continue;
      const el=$('#'+id+' .drawing');
      const model=id==='canvas'&&anim?.pan!=null?{...S,graph:{...S.graph,pan:anim.pan}}:
        id==='strip'&&S.relation&&!S.pattern?{...S,highlight:highlightColumn(selectedPaths())}:S;
      if(el.clientWidth&&el.clientHeight)el.innerHTML=draw(model,el.clientWidth,el.clientHeight,anim);
    }
  }
  function nav(){
    $('#order').innerHTML='<span>Reading order</span> '+(opts.rtl?'Right to left':'Left to right');
    $$('[data-motif]').forEach(el=>{
      const mode=el.dataset.motif;
      el.setAttribute('aria-pressed',opts.motif===mode);
      el.innerHTML=Draw.motifIcon(S.pattern?S.H:S.A,mode)+'<span>'+({book:'Book',F:'Letter F',foot:'Footprints'})[mode]+'</span>';
    });
    $('#groups').innerHTML=groups.slice(1).map((A,i)=>{
      const n=i+1;
      const sample=strip({...S,sample:true,A,H:A,current:one,view:'ambient',pattern:false,cosets:false,opts:{...opts,motif:'book',shade:false}},76,38,null,true);
      return '<button data-group="'+n+'" '+pressed(S.n===n)+'><span class="sample">'+sample+'</span><span>'+name(n)+'</span></button>';
    }).join('');
    const linePresentation=S.line&&S.H.indexIn(S.A)===1;
    $('#presentation').innerHTML=math(frz(S.n)+' = '+(linePresentation?pairPresentation():presentation(S.A)))+
      (opts.reveal?math(' ≅ '+abstract(S.A)):'');
    $('#choices').innerHTML=S.choices.map((a,i)=>{
      const enabled=S.H.gens.some(b=>eq(a,b));
      return '<div class="chip" style="--c:'+Draw.generatorColor(S,a)+'"><button data-gen="'+key(a)+'" '+pressed(enabled)+' title="'+(enabled?'Remove ':'Enable ')+describe(a)+'"><span class="check">'+(enabled?icon('check',13):'')+'</span>'+math(Draw.generatorName(S,a))+'</button>'+
        (i>=choices[S.n].length?'<button data-remove="'+key(a)+'" aria-label="Delete generator">×</button>':'')+'</div>';
    }).join('');
    const moves=[...new Map(S.H.gens.flatMap(a=>eq(a,inv(a))?[a]:[a,inv(a)]).map(a=>[key(a),a])).values()];
    $('#board').innerHTML=moves.map(a=>'<button class="move" data-move="'+key(a)+'" style="--c:'+Draw.generatorColor(S,a)+'" title="'+describe(a)+'">'+math(Draw.generatorName(S,a))+'</button>').join('')||'<small>Enable a generator below.</small>';
    pairProducts();
    $$('[data-view]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.view===S.view));
    $('#cosets').checked=S.cosets;
    $('#cosets').disabled=S.H.indexIn(S.A)===1;
    $('#arrange').hidden=!Draw.crossedBox(S.H);
    $('#rearrange').checked=S.rearrange;
    $('[data-action="relations"]').setAttribute('aria-pressed',!!S.relation);
  }
  function pairPresentation(){
    const {first,second}=S.line,a=genInk(first),b=genInk(second);
    return '⟨'+a+', '+b+' &nbsp;|&nbsp; '+a+'<sup>2</sup> = '+b+'<sup>2</sup> = 1⟩';
  }
  function pairProducts(){
    const row=$('#products'),chain=Draw.layout(S).line;
    row.hidden=!chain;
    if(!chain){row.innerHTML='';return}
    const {first,second}=chain;
    row.innerHTML=(S.H.indexIn(S.A)===1?'':math(pairPresentation()))+
      [[first,second],[second,first]].map((moves,i)=>
        '<button class="tint" data-pair="'+i+'" title="Play from the identity">'+icon('play',14)+
        format(moves)+math(' = '+ink(product(moves)))+'</button>').join('');
  }
  function summary(){
    const {A,H}=S,index=H.indexIn(A);
    const generators=math('⟨'+(H.gens.map(genInk).join(', ')||'1')+'⟩');
    const facts=opts.reveal?'<div class="facts flex">'+
      (H.type?math(frz(H.type)+' ≅ '+abstract(H))+'<span>IUC: <i class="iuc">'+iuc[H.type]+'</i></span>':
        'Order '+H.size+' '+math(abstract(H)))+
      '<span>Index <b>'+(index===Infinity?'∞':index)+'</b></span>'+
      (H.d?'<span>Period '+math(ink(E(H.d)))+'</span>':'')+'</div>':action('reveal','Reveal type');
    $('#summary').innerHTML='<div class="row"><div class="flex result"><h3>Generated subgroup</h3>'+generators+facts+'</div>'+
      '<div class="flex">'+(index!==1?'<button data-action="pattern" '+pressed(S.pattern)+'>'+(S.pattern?'Original frieze':H.d?'Subgroup frieze':'Subgroup orbit')+'</button>':'')+
      action('info','Details','chevron')+'</div></div>'+
      (S.cosets?'<p><span class="dot"></span>Identity component &nbsp; <span class="dot other"></span>'+(index===2?'Other coset':index>8?'Colors repeat outside the identity component':'Other components use additional colors')+'</p>':'');
  }
  function status(){
    const masked=isConjugation()&&S.hideAnswer&&eq(S.current,selectedPaths()[1][0]);
    const current=masked?resultLabel(S.current):S.line?indexed(S.current):label(S.current);
    $('#state').innerHTML='Current '+math(current);
    const formula=arr=>masked&&arr.length===1?math(current):
      format(arr)+(arr.length>1?math(' = '+(masked?current:label(product(arr)))):'');
    $('#calculation').innerHTML=S.saved?'<div>A &nbsp;'+formula(S.saved)+'</div><div>B &nbsp;'+formula(S.moves)+'</div><strong>'+
      (eq(product(S.saved),S.current)?'Same endpoint':'Different endpoints')+'</strong>':
      '<span class="caption">Word</span> '+formula(S.moves);
    $('#calculation').scrollLeft=$('#calculation').scrollWidth;
    $('[data-action="undo"]').disabled=!S.moves.length;
    $('[data-action="replay"]').disabled=!S.moves.length;
    $('[data-action="compare"]').innerHTML=icon('compare',17)+(S.saved?'End comparison':'Compare paths');
    $$('#board button').forEach(el=>el.setAttribute('aria-current',el.dataset.move===key(S.current)));
    $('#live').textContent=masked?'Hidden result':describe(S.current);
  }
  function render(){nav();status();summary();relations();scenes()}
  AnimationExport.bind($('[data-action="replay"]').parentElement);
  function apply(moves){
    queue.push(...moves);
    if(!busy)run();
  }
  function run(){
    if(!queue.length){busy=false;return}
    const continuing=busy;
    busy=true;
    const move=queue.shift(),token=version;
    if(move==='home'){
      S.current=one;S.moves=[];S.last=null;S.strip.pan=0;if(!S.trace)S.graph.pan=0;status();scenes(null,true);run();return;
    }
    const start=performance.now(),duration=reduced.matches?0:queue.length>8?130:Math.min(1050,530+Math.abs(move.n)*74);
    function tick(now){
      if(token!==version)return;
      const u=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
      if(u<1){
        // Track an offscreen destination during the move instead of
        // jumping the viewport to it on the first stationary frame.
        frame={move,q:(1-Math.cos(Math.PI*u))/2};
        if(!S.trace)frame.pan=S.graph.pan+(graphCenter(mul(S.current,move))-S.graph.pan)*frame.q;
        scenes(frame,true);requestAnimationFrame(tick);return;
      }
      frame=null;S.current=mul(S.current,move);S.moves.push(move);S.last=move;
      fitGraph();status();if(S.saved)relations();scenes(null,true);run();
    }
    tick(start);
    if(duration)AnimationExport.watch('Frieze path',()=>AnimationExport.snapshot(
      document.querySelectorAll('#strip .drawing > svg,#canvas .drawing > svg')),duration+120,continuing);
  }
  function go(a){
    stop();
    const delta=mul(inv(S.current),a);
    if(eq(delta,one))return scenes();
    const steps=opts.steps&&path(S.current,a,S.H.gens);
    apply(steps&&steps.length<=80?steps:[delta]);
  }
  function restrict(a){
    if((S.view==='only'||S.pattern)&&!S.H.has(a))return true;
    return false;
  }
  function open(title,body){
    modal.innerHTML='<div class="dialog-head"><h2>'+title+'</h2><button data-action="close" aria-label="Close">'+icon('close')+'</button></div>'+body;
    modal.showModal();
  }
  function reading(){
    const example=(rtl)=>{
      const [first,second]=rtl?[t,h]:[h,t];
      const result=mul(first,second);
      const picture=point=>strip({...S,A:groups[1],H:groups[1],current:point,view:'ambient',
        pattern:false,cosets:false,diagram:true,last:null,strip:{pan:0,zoom:52/138},
        opts:{...opts,motif:'book',numbers:true,shade:true,track:false,axes:false,centers:false,period:false}},158,108);
      const arrow=move=>'<span class="example-arrow" style="color:'+col(move)+'">'+math(label(move))+'<span>⟶</span></span>';
      const note=rtl?'Standard function composition reads '+math('<i>h</i>(<i>t</i>(<i>x</i>))')+' from the inside out.':'The Visual Algebra book and videos use this convention.';
      const steps=rtl?'Translate right, then reflect across ℓ₀.':'Reflect across ℓ₀, then translate right.';
      return '<button class="reading-choice" data-reading="'+(rtl?'rtl':'ltr')+'" '+pressed(opts.rtl===rtl)+'>'+
        '<span class="rule-name">'+(rtl?'Right to left':'Left to right')+(opts.rtl===rtl?icon('check',17):'')+'</span>'+
        '<span>'+note+'</span><span class="example">'+picture(one)+arrow(first)+picture(first)+arrow(second)+picture(result)+'</span>'+
        '<span>'+steps+' &nbsp; '+word([h,t],false)+math(' = '+ink(result))+'</span></button>';
    };
    open('Reading order','<div class="reading-guide"><p>Which move comes first in '+word([h,t],false)+'? Follow the pair numbered 0 in '+math(frz(1))+'.</p>'+
      example(false)+example(true)+
      '<p>The pair ends one step to the right in the first example and one step to the left in the second.</p>'+
      '<p>Choose a convention above. Your current picture stays in place. The app rewrites your moves in the chosen order.</p></div>');
  }
  function display(){
    const checks=(rows)=>rows.map(([k,l])=>'<label><input type="checkbox" data-opt="'+k+'" '+(opts[k]?'checked':'')+'>'+l+'</label>').join('');
    const dropdown=(k,l,items)=>'<label>'+l+'<select data-opt="'+k+'">'+items.map(([val,text])=>'<option value="'+val+'" '+(opts[k]===val?'selected':'')+'>'+text+'</option>').join('')+'</select></label>';
    open('Display','<div class="options"><h3>Frieze</h3>'+
      checks([['shade','Two-tone shading'],['track','Track one motif'],['axes','Reflection axes'],['centers','Rotation centers'],['all','Include inactive axes and centers'],['period','Mark the subgroup period']])+
      '<h3>Graph and notation</h3>'+
      dropdown('steps','Graph moves',[[false,'One motion'],[true,'Step by step']])+
      dropdown('words','Vertex labels',[[false,'Geometric'],[true,'Generator words']])+
      checks([['reveal','Show group types and index']])+'</div>');
  }
  function custom(){
    open('Add generators','<form id="custom"><p>Type one or more symmetries. Separate them with spaces or commas.</p>'+
      '<input id="entry" aria-label="Generators" autocomplete="off" spellcheck="false" autofocus placeholder="h_0, h_2" required>'+
      '<p>Use <code>t^3</code>, <code>h_2</code>, <code>r_-1</code>, <code>v</code> or <code>g_3</code>. The glide <code>g_2</code> differs from the square <code>g^2</code>.</p>'+
      '<label><input type="checkbox" id="replace">Replace the current generating set</label><p id="error" role="alert"></p><button class="primary">Apply generators</button></form>');
    $('#custom').onsubmit=e=>{
      e.preventDefault();
      const list=$('#entry').value.trim().split(/[,\s]+/).filter(Boolean).map(parse);
      const error=!list.length||list.some(a=>!a)?'Use a valid symbol and an integer between −10⁹ and 10⁹.':
        list.some(a=>eq(a,one))?'The identity adds no new moves.':
        list.some(a=>!S.A.has(a))?'That set contains a symmetry outside this group. Try Frz₁.':'';
      if(error){$('#error').textContent=error;return}
      const gens=$('#replace').checked?[]:[...S.H.gens];
      for(const a of list){
        if(!S.choices.some(b=>eq(a,b)))S.choices.push(a);
        if(!gens.some(b=>eq(a,b)))gens.push(a);
      }
      modal.close();changeGens(gens);
    };
  }
  function examples(){
    const i=S.index,B=S.A.B,X=S.A.X,V=S.A.V,list=[];
    if(X&&V)list.push([[X,V],[V,X]]);
    if(V)list.push([[B,V],[V,B]]);
    if(X)list.push([[B,X,B],[X]]);
    if(X)list.push([[X,X],[]]);
    if(V)list.push([[V,V],[]]);
    if(S.A.has(g))list.push([[g,g],[E(2)]]);
    if(S.A.has(t)&&V)list.push([[t,v],[g]]);
    for(const f of [1,3]){
      if(!S.A.reps.has(f))continue;
      const a=E(i*S.A.d+(S.n===2&&f===3?1:0),f);
      list.push([[a,E(S.A.d)],[mul(a,E(S.A.d))],true]);
    }
    if(S.n===7)list.push([[E(i),t],[E(i+1)],true]);
    if(S.n===6)list.push([[E(i,i%2?2:0),g],[E(i+1,(i+1)%2?2:0)],true]);
    return list;
  }
  const isConjugation=()=>!S.saved&&S.relation==='conjugation';
  function selectedPaths(){
    if(S.saved)return [S.saved,S.moves];
    if(isConjugation())return Frieze.conjugation(S.by,S.target,opts.rtl);
    return examples()[S.relation-1];
  }
  function highlightColumn([,[result]]){
    return isConjugation()&&(result.f&1)?result.n/2:0;
  }
  const indexed=a=>a.f&1?letters(Frieze.family(a),a.n):Draw.short(a);
  function generatingSets(){
    const options=[
      [],
      [['Translation and two reflections',[t,h,v]],['Two reflections',[h,E(1,1)]],['Mirrors two intervals apart',[h,E(2,1)]],['Glide and reflection',[g,h]],['Two perpendicular mirrors',[h,v]]],
      [['Glide and reflection',[g,h]],['Reflection and half-turn',[h,E(1,3)]],['Two reflections',[h,E(2,1)]]],
      [['Translation and reflection',[t,h]],['Two reflections',[h,E(1,1)]],['Mirrors two intervals apart',[h,E(2,1)]]],
      [['Translation and half-turn',[t,r]],['Two half-turns',[r,E(1,3)]]],
      [['Translation and flip',[t,v]],['Glide and flip',[g,v]],['Translation and glide',[t,g]]],
      [['One glide',[g]],['Steps of 2 and 3',[E(2),E(3,2)]]],
      [['One translation',[t]],['Steps of 2 and 3',[E(2),E(3)]]]
    ];
    return options[S.n];
  }
  function chooseSet(gens){
    const keep=isConjugation()?{target:S.target,by:S.by,relation:S.relation,hideAnswer:S.hideAnswer}:null;
    select(S.n,gens);
    if(keep)Object.assign(S,keep);
    if(S.H.indexIn(S.A)!==1){
      S.view=S.line?'only':'highlight';
      S.cosets=eq(gens[0],g);
    }
    render();
  }
  function sets(){
    const items=generatingSets().map(([title,gens],i)=>{
      const H=subgroup(gens),index=H.indexIn(S.A);
      const pair=Frieze.alternatingLine(H);
      const selected=gens.length===S.H.gens.length&&gens.every(a=>S.H.gens.some(b=>eq(a,b)));
      const description=pair?'Alternating line':!H.d?'Square':S.n===1&&index===2?'Interlocking cosets':
        gens.length===3?'Box graph':H.X||H.V?'Ladder':gens.length===2?'Arcs above and below the line':'Infinite line';
      const scope=index===1?'Full group':index===Infinity?'Finite subgroup':'Index '+index+' subgroup';
      return '<button class="set-choice" '+pressed(selected)+' data-set="'+i+'"><span><b>'+title+'</b><small>'+description+(opts.reveal?' · '+scope:'')+'</small></span>'+
        math('⟨'+gens.map(a=>Draw.generatorInk({H,line:pair},a)).join(', ')+'⟩')+'</button>';
    }).join('');
    open('Generating sets',items+'<p>Choose a set to start at the identity. Use the generator checkboxes to change individual edges.</p>');
  }
  function conjugationPicker(){
    const {targets,by}=Frieze.conjugationChoices(S.A);
    function buttons(name,items,title){
      const a=S[name],symbol=Frieze.family(a);
      const value=symbol+(symbol==='v'?'':symbol==='t'?(a.n===1?'':'^'+a.n):'_'+a.n);
      return '<div class="pick" role="group" aria-label="'+title+'"><h3>'+title+'</h3>'+
        items.map(move=>'<button data-pick="'+name+'" data-value="'+key(move)+'" '+pressed(eq(move,a))+
          ' title="'+describe(move)+'" style="--c:'+col(move)+'">'+math(indexed(move))+'</button>').join('')+
        '<form class="custom-pick" data-field="'+name+'"><input required spellcheck="false" autocomplete="off" aria-label="'+title+'" value="'+value+
        '" title="Enter a symmetry such as h_3, r_-1, t^2 or g"><button aria-label="Apply '+title+'" title="Apply">'+icon('check',15)+'</button></form></div>';
    }
    return '<div class="conjugation-picker">'+buttons('target',targets,'Conjugate')+buttons('by',by,'By')+
      '<label><input id="hide-answer" type="checkbox" '+(S.hideAnswer?'checked':'')+'>Hide answer</label></div>';
  }
  function conjugationNote(result){
    const target=S.target;
    if(S.hideAnswer){
      if(target.f&1)return target.f===1?'Which axis gives the same reflection?':'Which point gives the same half-turn?';
      return 'Which single move has the same effect?';
    }
    if(!S.A.X)return 'This group is abelian. Every conjugation leaves the chosen symmetry unchanged.';
    if(eq(target,v))return 'The top-bottom flip commutes with every symmetry in this group, so every conjugation fixes it.';
    if(target.f&1){
      const reflection=target.f===1;
      const place=n=>math(letters(reflection?'ℓ':'p',n));
      const type=reflection?'reflection axis':'half-turn center';
      const where=eq(target,result)?'The '+type+' stays at '+place(target.n)+'.':
        'The '+type+' moves from '+place(target.n)+' to '+place(result.n)+'.';
      const parity='Both indices are '+(target.n%2?'odd':'even')+'.';
      return where+' '+parity;
    }
    const kind=target.f===0?'translation':'glide';
    return eq(target,result)?'The '+kind+' keeps its direction and distance.':
      'The '+kind+' reverses direction and keeps the same distance.';
  }
  function conjugationRule(){
    const x=S.by,y=S.target;
    if(!(y.f&1)||eq(x,v))return '';
    const m=Frieze.family(y),z=Frieze.family(x);
    const di='<i>i</i>',dk='<i>k</i>';
    const forward=z==='t'?letters(z,dk,true):letters(z,dk);
    const backward=x.f&1?forward:z==='t'?letters(z,'−'+dk,true):letters(z,'−'+dk);
    const sub=x.f&1?'2'+dk+'−'+di:di+(opts.rtl?'+':'−')+'2'+dk;
    return '<span class="general-rule">'+math(forward+' '+letters(m,di)+' '+backward+' = '+letters(m,sub))+'</span>';
  }
  function resultLabel(result){
    if(!S.hideAnswer)return indexed(result);
    if(result.f&1)return letters(Frieze.family(result),'?');
    return '?';
  }
  // Keep the whole square in view while the frieze runs. The path
  // selectors follow the arrows in time order under either convention.
  function pathControls(){
    const row=$('#paths');
    row.hidden=!isConjugation();
    if(row.hidden){S.trace=null;row.innerHTML='';return}
    S.trace=Frieze.conjugationPaths(selectedPaths());
    for(const p of S.trace)p.available=S.view!=='only'||(S.H.has(p.from)&&S.H.has(p.to));
    const order=S.hideAnswer?[0,1]:[0,1,3,2];
    if(!order.includes(S.side)||!S.trace[S.side]?.available)S.side=-1;
    const buttons=order.map(i=>{
      const p=S.trace[i],direct=i===3,caption=math(indexed(p.move));
      const lead=direct?'<span class="caption">or</span>':i?'<span aria-hidden="true">→</span>':'';
      return lead+'<button data-side="'+i+'" '+pressed(S.side===i)+(p.available?'':' disabled')+
        ' style="--c:'+(direct?'#8b34c6':col(p.move))+'" title="Highlight '+['top','right','bottom','left'][i]+' arrow">'+
        (direct?'<span class="direct-key"></span>':'')+caption+'</button>';
    }).join('');
    const note=order.some(i=>!S.trace[i].available)?'Choose Full group to see all corners.':'';
    row.innerHTML='<div class="flex path-picker" role="group" aria-label="Highlight a path through the Cayley graph">'+
      '<button data-side="-1" '+pressed(S.side===-1)+'>All paths</button>'+buttons+'</div>'+
      (note?'<div class="path-key">'+note+'</div>':'');
  }
  // Use a common, fixed grid for every picture. The labels travel with
  // their original motifs, so the two routes can be read without playback.
  function diagram(pair){
    const [a,b]=pair,same=eq(product(a),product(b));
    const triangle=same&&a.length===2&&b.length<=1;
    const square=same&&((a.length===2&&b.length===2)||(a.length===3&&b.length===1));
    const conjugating=isConjugation(),result=b[0];
    const highlight=highlightColumn(pair);
    // On phones crop both sides of the common grid by the same amount.
    // Keep enough columns to see the marked motifs through all three moves.
    let radius=narrow.matches?1:3;
    if(square){
      let column=highlight;
      for(const move of [one,...a]){
        column=Frieze.sx(move)*column+move.n;
        radius=Math.max(radius,Math.min(4,Math.ceil(Math.abs(column))));
      }
    }
    const unit=square?narrow.matches?50:56:78;
    const tw=square?(2*radius+1)*unit:236,th=square?154:148,dx=tw+(narrow.matches?70:106),dy=224;
    const columns=square?1:Math.max(2,a.length,b.length);
    const width=tw+dx*columns+8,height=th+(triangle?78:dy)+8;
    const start=[tw/2+4,th/2+4],at=(i,j)=>[start[0]+dx*i,start[1]+dy*j];
    const end=triangle?at(2,0):square?at(a.length===3?0:1,1):at(columns,0);
    const focus=pair[2]&&[1,3].includes(a[0].f)?a[0]:null;
    // In the conjugation square the left column shows the resulting
    // mirror or center, and the right column shows the original one.
    // A half-integral center sits between two adjacent numbered columns.
    let tiles='',arrows='';
    const drawTile=([x,y],point)=>{
      const last=focus?(eq(point,one)?focus:point):null;
      const outer=conjugating&&x===start[0]&&!S.hideAnswer&&!eq(result,a[1])?result:null;
      const reference=square||!focus?{inner:conjugating?a[1]:null,outer}:null;
      const mini=strip({...S,current:point,last,pattern:false,diagram:true,view:'ambient',cosets:false,
        reference,highlight,
        opts:{...opts,numbers:true,shade:true,track:false,axes:!square,centers:!square,all:false,period:false,motif:'book'},
        strip:{pan:0,zoom:unit/138}},tw,th);
      tiles+='<svg class="tile" x="'+(x-tw/2)+'" y="'+(y-th/2)+'" width="'+tw+'" height="'+th+'" data-point="'+key(point)+'">'+mini+'</svg>';
    };
    function arrow(from,to,move,curve=false,direct=false){
      const [x,y]=from,[u,v]=to,c=direct?'#8b34c6':eq(move,one)?'#667983':col(move);
      const horizontal=y===v,sign=Math.sign(horizontal?u-x:v-y);
      const x1=x+(horizontal?sign*(tw/2+8):0),x2=u-(horizontal?sign*(tw/2+8):0);
      const y1=y+(horizontal?0:sign*80),y2=v-(horizontal?0:sign*80);
      let line='M'+x1+' '+y1+'L'+x2+' '+y2, angle=Math.atan2(y2-y1,x2-x1)*180/Math.PI;
      let tx=(x1+x2)/2+(horizontal?0:-22),ty=(y1+y2)/2+(horizontal?-20:0),ex=x2,ey=y2;
      if(curve){
        const bottom=height-4;
        ex=u;ey=v+th/2;
        line='M'+x+' '+ey+'C'+(x+80)+' '+bottom+' '+(u-80)+' '+bottom+' '+ex+' '+ey;
        angle=Math.atan2(ey-bottom,80)*180/Math.PI;
        tx=(x+u)/2;ty=ey+32;
      }
      const symbol=direct?resultLabel(move):focus||conjugating?indexed(move):Draw.short(move);
      arrows+='<path d="'+line+'" fill="none" stroke="'+c+'" stroke-width="2.5"'+(direct?' stroke-dasharray="7 5"':'')+'/>' +
        '<path d="M0 0L-11 5V-5Z" transform="translate('+ex+' '+ey+') rotate('+angle+')" fill="'+c+'"/>'+
        '<foreignObject x="'+(tx-42)+'" y="'+(ty-18)+'" width="84" height="36"><div class="arrow-tag" style="color:'+c+'">'+math(symbol)+'</div></foreignObject>';
    }
    drawTile(start,one);
    if(square||triangle){
      const routeA=triangle?[at(1,0),end]:a.length===3?[at(1,0),at(1,1),end]:[at(1,0),end];
      const routeB=b.length===2?[at(0,1),end]:[end];
      for(const [moves,route] of [[a,routeA],[b,routeB]]){
        let point=one,prev=start;
        route.forEach((pos,i)=>{
          const move=moves[i]||one;
          point=mul(point,move);
          if(conjugating&&route===routeA&&i===2)arrow(pos,prev,inv(move));
          else arrow(prev,pos,move,triangle&&route===routeB,conjugating&&route===routeB);
          if(pos!==end)drawTile(pos,point);
          prev=pos;
        });
      }
      drawTile(end,product(a));
    }else{
      // Custom paths may have different endpoints. Repeat the starting
      // picture in each row so all intermediate configurations stay aligned.
      for(const [row,moves] of [a,b].entries()){
        if(row)drawTile(at(0,row),one);
        let point=one;
        (moves.length?moves:[one]).forEach((move,i)=>{
          point=mul(point,move);
          arrow(at(i,row),at(i+1,row),move);
          drawTile(at(i+1,row),point);
        });
      }
    }
    const size=square&&narrow.matches?Math.round(width*.68):Math.min(width,Math.max(570,Math.round(width*.78)));
    return '<div class="routes"><svg class="diagram" viewBox="0 0 '+width+' '+height+'" style="max-width:'+width+'px;min-width:'+size+'px">'+tiles+arrows+'</svg></div>';
  }
  function relations(){
    pathControls();
    const panel=$('#relations');
    panel.hidden=!S.relation;
    if(!S.relation){panel.innerHTML='';return}
    const pair=selectedPaths(),conjugating=isConjugation();
    const tabs='<div class="segmented" role="group" aria-label="Relation type">'+
      '<button data-category="basic" '+pressed(!conjugating)+'>Basic relations</button>'+
      '<button data-category="conjugation" '+pressed(conjugating)+'>Conjugation</button></div>';
    const basic=()=>'<div class="flex equations">'+examples().map(([a,b],i)=>'<button data-rel="'+(i+1)+'" '+pressed(S.relation===i+1)+'>'+format(a)+' = '+format(b)+'</button>').join('')+'</div>';
    const written=opts.rtl?[...pair[0]].reverse():pair[0];
    const longWord=conjugating?math(written.map(a=>'<span style="color:'+col(a)+'">'+indexed(a)+'</span>').join(' ')):format(pair[0]);
    const single=conjugating?math('<span style="color:#8b34c6">'+resultLabel(pair[1][0])+'</span>'):format(pair[1]);
    panel.innerHTML='<div class="row head">'+(S.saved?'<h2>Compare paths</h2>':tabs)+'<div class="flex">'+
      (pair[2]?'<label>i <input type="number" id="index" min="-10000" max="10000" value="'+S.index+'"></label>':'')+
      (!S.saved?action('both','Play both','play')+action('next','Next step'):'')+
      '<button data-action="closeRelations" aria-label="Close relations">'+icon('close',16)+'</button></div></div>'+
      (S.saved?'':conjugating?conjugationPicker():basic())+
      diagram(pair)+'<div class="path-controls"><button class="tint" data-play="0">'+icon('play',14)+longWord+'</button>'+
      '<span class="conclusion">'+(eq(product(pair[0]),product(pair[1]))?' = ':' ≠ ')+'</span><button class="tint" data-play="1">'+icon('play',14)+single+'</button>'+
      (conjugating?'<p class="conjugation-note">'+conjugationNote(pair[1][0])+'</p>'+(S.hideAnswer?'':conjugationRule()):'')+'</div>';
  }
  function showRelations(scroll=true){
    S.side=-1;S.graph.pan=0;
    render();
    if(scroll)$('#relations').scrollIntoView({block:'nearest'});
  }
  function startPlayback(){
    const pan=S.graph.pan;
    S.pattern=false;home();S.step=0;
    if(isConjugation()){
      S.graph.pan=pan;
      if(S.view==='only'&&!selectedPaths()[0].every(S.H.has))S.view='ambient';
    }else{
      S.view='ambient';S.cosets=false;
    }
  }
  function play(which){
    const pair=selectedPaths();
    const moves=which===2?[...pair[0],'home',...pair[1]]:pair[which];
    startPlayback();
    if(S.saved&&which===0)S.saved=pair[1];
    render();apply(moves);
  }
  const actions={
    reading,display,sets,add:custom,close:()=>modal.close(),
    restore:()=>isConjugation()?chooseSet(defaults[S.n]):select(S.n),
    reset(){home();S.saved=null;S.step=0;render()},
    undo(){
      stop();S.moves.pop();S.current=product(S.moves);S.last=S.moves.at(-1);
      fitGraph();status();relations();scenes();
    },
    replay(){const moves=S.moves;home();status();apply(moves)},
    compare(){
      if(S.saved){S.saved=null;S.relation=null}
      else{S.saved=S.moves;home();S.relation=1}
      render();
    },
    relations(){
      if(S.relation&&!S.saved)return actions.closeRelations();
      S.saved=null;S.relation=S.n===1?8:1;S.index=0;S.step=0;showRelations();
    },
    closeRelations(){S.relation=null;S.saved=null;fitGraph();render()},
    both:()=>play(2),
    next(){
      if(busy)return;
      const [a,b]=selectedPaths(),steps=[...a,'home',...b];
      if(!S.step||S.step>=steps.length){startPlayback();render()}
      apply([steps[S.step++]]);
    },
    curtains(){
      select(1,[g,h]);S.cosets=true;S.view='highlight';render();
    },
    pattern(){
      S.pattern=!S.pattern;home();S.saved=null;S.cosets=false;
      S.view=S.pattern?'only':'highlight';render();
    },
    reveal(){opts.reveal=true;render()},
    expand(){
      const full=$('#graph').classList.toggle('full');
      const b=$('[data-action="expand"]');
      b.innerHTML=icon(full?'collapse':'expand');b.title=full?'Restore size':'Enlarge graph';
      b.setAttribute('aria-label',b.title);document.body.classList.toggle('expanded',full);scenes();
    },
    info(){
      const H=S.H;
      open('Generated subgroup','<p class="big">'+math(S.line?pairPresentation():presentation(H))+'</p>'+
        '<p>This presentation uses a standard generating set for the subgroup.</p>'+
        '<p>'+(H.d?'The shortest positive translation is '+math(ink(E(H.d)))+'.':'This finite group contains no nonidentity translations.')+'</p>'+
        '<p>'+[1,3].filter(f=>H.reps.has(f)).map(f=>{
          const a=H.reps.get(f);
          return (f===1?'Reflection axes ':'Rotation centers ')+math(letters(f===1?'ℓ':'p',H.d?Frieze.mod(a.n,H.d):a.n))+
          (H.d?' and every '+H.d+' index step'+(H.d===1?'':'s')+' in either direction.':'.');
        }).join('</p><p>')+'</p><p>The identity component consists of products of the selected generators and their inverses. The index counts all components, including those beyond the visible window.</p>');
    },
    help(){
      open('Using the frieze explorer','<p>Choose a group across the top. Click a switchboard key, a dashed line, a green center or the horizontal axis to apply a motion. The green and gold outline marks the tracked motif. Gold marks the current vertex outside Conjugation.</p>'+
        '<p>Drag either diagram horizontally. Use − and + to zoom, and the home icon to recenter. Reset clears the path.</p>'+
        '<p>Check generators to draw their edges. View subgroup fades the other components. Subgroup only redraws the identity component on its own. Color cosets shows all components together.</p>'+
        '<p>In Frz₁, replace h or v with r. Use Rearrange to put the crossing edges along the sides of the box. Uncheck it to return to the original layout.</p>'+
        '<p>Click a vertex to go there. Step by step uses a shortest path when available. Across components or for very long paths, it applies the net motion. Compare paths saves A and starts B at the identity.</p>'+
        '<p>Here '+math('h = h<sub>0</sub>, r = r<sub>0</sub>, v = g<sub>0</sub>')+' and '+math('g = g<sub>1</sub> = tv')+'. Indices and periods use the original grid of Frz₁, even in subgroups.</p>'+
        '<p>Use Numbers beside the motifs to toggle numbering. Relations always uses numbered book motifs. Follow the blue column against the fixed grid. For a mirror or center between columns, follow both neighbors.</p>'+
        '<p>In Conjugation, start at the top left and compare the two routes to the bottom right. Hide the answer to predict its label.</p>'+
        '<p>The graph shows the four paths while the frieze moves. Gold marks the start and purple marks the endpoint. The four labeled arrows overlay the generator graph. The dashed purple arrow is the conjugate. Select a path above the graph to see it alone.</p>'+
        '<p>The word is read '+(opts.rtl?'right to left':'left to right')+'. Select the reading direction in the top bar to see both conventions. Shading and tracking are visual aids and do not define the symmetry group.</p>');
    },
    ideas(){
      open('Things to try',ideas.map(([id,title,p])=>'<button class="idea" data-idea="'+id+'"><b>'+title+'</b><span>'+p+'</span></button>').join(''));
    }
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('button,[data-node],[data-move]');
    if(!b||b.disabled)return;
    const d=b.dataset;
    if(d.action)return actions[d.action]();
    if(d.set!==undefined){modal.close();return chooseSet(generatingSets()[+d.set][1])}
    if(d.pair!==undefined){
      const {first,second}=S.line;
      home();S.saved=null;S.relation=null;render();
      return apply(+d.pair?[second,first]:[first,second]);
    }
    if(d.reading){opts.rtl=d.reading==='rtl';S.step=0;modal.close();return render()}
    if(d.motif){opts.motif=d.motif;return render()}
    if(d.group)return navigate('frz'+d.group);
    if(d.gen||d.remove){
      const id=d.gen||d.remove,remaining=S.H.gens.filter(a=>key(a)!==id);
      if(d.remove)S.choices=S.choices.filter(a=>key(a)!==id);
      else if(remaining.length===S.H.gens.length)remaining.push(decode(id));
      return changeGens(remaining);
    }
    if(d.move){
      if(restrict(decode(d.move)))return;
      return apply([decode(d.move)]);
    }
    if(d.node)return go(decode(d.node));
    if(d.view){
      S.view=d.view;S.graph.pan=0;
      if(S.view!=='only')S.pattern=false;
      if(S.view!=='highlight')S.cosets=false;
      if(S.view==='only'&&(!S.H.has(S.current)||busy))home();
      fitGraph();return render();
    }
    if(d.zoom){
      const scene=S[b.parentNode.dataset.target];
      if(d.zoom==='home')scene.pan=scene===S.strip&&S.pattern?(S.H.X?.n||0)/2:0;
      else scene.zoom=Math.min(2,Math.max(.62,scene.zoom*(d.zoom==='in'?1.2:1/1.2)));
      return scenes();
    }
    if(d.category){
      S.relation=d.category==='conjugation'?'conjugation':S.n===1?8:1;
      S.step=0;return showRelations();
    }
    if(d.side!==undefined){
      S.side=+d.side===S.side?-1:+d.side;
      pathControls();scenes();
      return $('#paths [data-side="'+d.side+'"]').focus({preventScroll:true});
    }
    if(d.pick){
      S[d.pick]=decode(d.value);S.step=0;S.side=-1;S.graph.pan=0;status();relations();return scenes();
    }
    if(d.rel){S.relation=+d.rel;S.step=0;return relations()}
    if(d.play!==undefined)return play(+d.play);
    if(d.idea){
      navigate(d.idea);
      const [,title,detail]=ideas.find(([id])=>id===d.idea);
      showExample(title,detail);
    }
  });
  document.addEventListener('submit',e=>{
    const field=e.target.dataset.field;
    if(!field)return;
    e.preventDefault();
    const picks={};
    for(const input of $$('.custom-pick input')){
      const a=parse(input.value);
      if(!a||eq(a,one)||!S.A.has(a)){
        input.setCustomValidity(!a?'Try h_3, r_-1, t^2 or g.':eq(a,one)?'Choose a nonidentity symmetry.':'This symmetry is outside the selected frieze group.');
        input.oninput=()=>input.setCustomValidity('');
        return input.reportValidity();
      }
      picks[input.form.dataset.field]=a;
    }
    stop();Object.assign(S,picks);S.step=0;S.side=-1;S.graph.pan=0;status();relations();scenes();
  });
  document.addEventListener('change',e=>{
    const el=e.target,k=el.dataset.opt;
    if(k){
      opts[k]=el.type==='checkbox'?el.checked:el.value==='true';
      render();
    }
    if(el.id==='index'){S.index=Math.min(10000,Math.max(-10000,Math.trunc(+el.value)));S.step=0;relations()}
    if(el.id==='hide-answer'){S.hideAnswer=el.checked;S.side=-1;status();relations();scenes()}
    if(el.id==='rearrange'){S.rearrange=el.checked;fitGraph();scenes()}
    if(el.id==='cosets'){
      S.cosets=el.checked;
      if(S.cosets){S.pattern=false;S.view='highlight'}
      render();
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!modal.open&&$('#graph').classList.contains('full'))actions.expand();
    if(['Enter',' '].includes(e.key)&&e.target.matches('g[role=button]')){
      e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    }
  });
  modal.addEventListener('click',e=>{
    const r=modal.getBoundingClientRect();
    if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close();
  });
  for(const [id,which] of [['strip','strip'],['canvas','graph']]){
    const el=$('#'+id+' .drawing');
    let drag=null,moved=false;
    el.onpointerdown=e=>{
      if(e.button!==0)return;
      moved=false;drag={x:e.clientX,pan:S[which].pan};
    };
    el.onpointermove=e=>{
      if(!drag||!e.buttons)return;
      if(!moved&&Math.abs(e.clientX-drag.x)<5)return;
      moved=true;el.setPointerCapture(e.pointerId);
      const {P,dx}=Draw.layout(S,el.clientWidth);
      if(which==='graph'&&!P.d)return;
      const spacing=which==='strip'?138*S.strip.zoom:dx;
      S[which].pan=drag.pan+(drag.x-e.clientX)/spacing;scenes();
    };
    el.onpointerup=el.onpointercancel=()=>drag=null;
    el.addEventListener('click',e=>{if(moved){e.stopPropagation();moved=false}},true);
    new ResizeObserver(()=>scenes()).observe(el);
  }
  narrow.addEventListener('change',()=>{if(S.relation)relations()});
  const ideas=[
    ['curtains','Find the two cosets of ⟨g,h⟩','Remove t and v from Frz₁ and add g. The glide crosses the box with each step. Color cosets reveals two interlocking curtains. Turn it off to isolate the identity component.'],
    ['adjacent','Two reflections generate an infinite line','Start with ⟨h₀, h₁⟩ in Frz₃. Play both products, then switch to translation and reflection under Generating sets. How does the line become a ladder?'],
    ['apart','Move the second mirror','Compare ⟨h₀, h₂⟩ with ⟨h₀, h₁⟩ inside Frz₁. What changes about the period and index?'],
    ['four','A finite subgroup','Start with ⟨h, v⟩. How many vertices can you reach?'],
    ['conjugation','Conjugation preserves structure','Follow the blue pair through t, h₀ and t⁻¹. Try h₁ instead of h₀. Which axes can you reach from each mirror?'],
    ['relation','Move a mirror','Compare hᵢ followed by t with a single reflection. Change i and play both paths.']
  ];
  const prompts={
    curtains:'Can you trace both interlocking curtains in the box graph?',
    adjacent:'Multiply two reflections in opposite orders. Which way do you move?',
    apart:'Move the mirrors farther apart. What happens to the shortest translation?',
    four:'How many vertices can you reach using just two perpendicular mirrors?',
    conjugation:'Translate, reflect, then translate back. Where is the new mirror?',
    relation:'Which single reflection has the same effect as a reflection followed by a translation?'
  };
  function buildLanding(){
    const arrow='<span class="forward" aria-hidden="true">→</span>';
    $('#directory').innerHTML=groups.slice(1).map((A,i)=>{
      const n=i+1;
      const preview=strip({A,H:A,current:one,view:'ambient',sample:true,opts:{motif:'book',shade:true}},164,40,null,true);
      return '<a href="#frz'+n+'"><span>'+name(n)+'</span><span class="preview" aria-hidden="true">'+preview+
        '</span>'+math('⟨'+defaults[n].map(ink).join(', ')+'⟩')+arrow+'</a>';
    }).join('');
    $('#starters').innerHTML=ideas.map(([id,title])=>
      '<a href="#'+id+'"><span>'+title+'<small>'+prompts[id]+'</small></span>'+arrow+'</a>').join('');
  }
  function navigate(id){
    if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
    route();
  }
  const appTitle=document.title;
  function route(initial=false){
    const id=location.hash.slice(1),group=/^frz([1-7])$/.exec(id);
    const example=ideas.find(([key])=>key===id);
    const landing=!group&&!example;
    const title=group?'Frz'+'₀₁₂₃₄₅₆₇'[+group[1]]:example?.[1];
    document.title=landing?appTitle:title+' · '+appTitle;
    stop();
    modal.close();
    if($('#graph').classList.contains('full'))actions.expand();
    $('#landing').hidden=!landing;
    $('#explorer').hidden=$('.tools').hidden=landing;
    if(!initial)$(landing?'#landing h2':'h1').focus({preventScroll:true});
    window.scrollTo(0,0);
    showExample(example?.[1],example && prompts[id]);
    if(landing)return;
    if(group)return select(+group[1]);
    if(id==='curtains')return actions.curtains();
    if(id==='adjacent')return select(3,[h,E(1,1)]);
    if(id==='conjugation'||id==='relation'){
      select(1);
      S.relation=id==='conjugation'?'conjugation':8;
      if(id==='relation')S.index=1;
      return showRelations(false);
    }
    select(1,[h,id==='four'?v:E(2,1)]);
    S.view='highlight';render();
  }
  buildLanding();
  window.addEventListener('hashchange',()=>route());
  route(true);
})();
