(()=>{
  'use strict';
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const {E,one,eq,key,decode,t,h,v,r,g,mul,inv,product,subgroup,groups,iuc,defaults,choices,parse,path}=Frieze;
  const {col,math,letters,label,ink,word,fri,abstract,presentation,strip,graph,describe}=Draw;
  const modal=$('#dialog'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const opts={numbers:false,shade:true,track:true,axes:true,centers:true,period:false,all:false,motif:'book',
    words:false,rtl:false,steps:false,reveal:true};
  const S={opts,graph:{zoom:1,pan:0},strip:{zoom:1,pan:0}};
  const pressed=b=>'aria-pressed="'+!!b+'"';
  const name=n=>math(fri(n))+' <span class="iuc">'+iuc[n]+'</span>';
  const action=(a,text,ic='')=>'<button data-action="'+a+'">'+(ic?icon(ic,16):'')+text+'</button>';
  const format=arr=>word(arr,opts.rtl);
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
    Object.assign(S,{n,A:groups[n],H:subgroup(gens),choices:[...choices[n]],view:'ambient',
      pattern:false,cosets:false,saved:null,relation:null,index:0,step:0});
    for(const a of gens)if(!S.choices.some(b=>eq(a,b)))S.choices.push(a);
    render();
  }
  function changeGens(gens){
    S.pattern=false;home();S.saved=null;S.relation=null;S.H=subgroup(gens);
    if(S.H.indexIn(S.A)===1)S.cosets=false;
    render();
  }
  function fit(){
    const P=S.view==='only'?S.H:S.A, a=S.current;
    if(!P.has(a))return;
    const k=P.coords(a).k,bounds=$('#canvas').clientWidth/(2*(P.X&&P.V?136:120)*S.graph.zoom)-.65;
    if(Math.abs(k-S.graph.pan)>Math.max(0,bounds))S.graph.pan=k;
    const focus=a.n+Frieze.sx(a)*(S.pattern?(S.H.X?.n||0)/2:0);
    if(Math.abs(focus-S.strip.pan)>$('#strip').clientWidth/(276*S.strip.zoom)-.45)S.strip.pan=focus;
  }
  function scenes(anim=frame){
    for(const [id,draw] of [['strip',strip],['canvas',graph]]){
      const el=$('#'+id+' .drawing');
      if(el.clientWidth&&el.clientHeight)el.innerHTML=draw(S,el.clientWidth,el.clientHeight,anim);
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
    $('#presentation').innerHTML=math(fri(S.n)+' = '+presentation(S.A))+
      (opts.reveal?math(' ≅ '+abstract(S.A)):'');
    $('#choices').innerHTML=S.choices.map((a,i)=>{
      const enabled=S.H.gens.some(b=>eq(a,b));
      return '<div class="chip" style="--c:'+col(a)+'"><button data-gen="'+key(a)+'" '+pressed(enabled)+' title="'+(enabled?'Remove ':'Enable ')+describe(a)+'"><span class="check">'+(enabled?icon('check',13):'')+'</span>'+math(Draw.short(a))+'</button>'+
        (i>=choices[S.n].length?'<button data-remove="'+key(a)+'" aria-label="Delete generator">×</button>':'')+'</div>';
    }).join('');
    const moves=[...new Map(S.H.gens.flatMap(a=>eq(a,inv(a))?[a]:[a,inv(a)]).map(a=>[key(a),a])).values()];
    $('#board').innerHTML=moves.map(a=>'<button class="move" data-move="'+key(a)+'" style="--c:'+col(a)+'" title="'+describe(a)+'">'+math(Draw.short(a))+'</button>').join('')||'<small>Enable a generator below.</small>';
    $$('[data-view]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.view===S.view));
    $('#cosets').checked=S.cosets;
    $('#cosets').disabled=S.H.indexIn(S.A)===1;
    $('[data-action="relations"]').setAttribute('aria-pressed',!!S.relation);
  }
  function summary(){
    const {A,H}=S,index=H.indexIn(A);
    const generators=math('⟨'+(H.gens.map(ink).join(', ')||'1')+'⟩');
    const facts=opts.reveal?'<div class="facts flex">'+
      (H.type?math(fri(H.type)+' ≅ '+abstract(H))+'<span class="iuc">IUC <i>'+iuc[H.type]+'</i></span>':'Order '+H.size+' '+math(abstract(H)))+
      '<span>Index <b>'+(index===Infinity?'∞':index)+'</b></span>'+
      (H.d?'<span>Period '+math(ink(E(H.d)))+'</span>':'')+'</div>':action('reveal','Reveal type');
    $('#summary').innerHTML='<div class="row"><div class="flex result"><h3>Generated subgroup</h3>'+generators+facts+'</div>'+
      '<div class="flex">'+(index!==1?'<button data-action="pattern" '+pressed(S.pattern)+'>'+(S.pattern?'Original frieze':H.d?'Subgroup frieze':'Subgroup orbit')+'</button>':'')+
      action('info','Details','chevron')+'</div></div>'+
      (S.cosets?'<p><span class="dot"></span>Identity component &nbsp; <span class="dot other"></span>'+(index===2?'Other coset':index>8?'Colors repeat outside the identity component':'Other components use additional colors')+'</p>':'');
  }
  function status(){
    $('#state').innerHTML='Current '+math(label(S.current));
    const formula=arr=>format(arr)+(arr.length>1?math(' = '+label(product(arr))):'');
    $('#calculation').innerHTML=S.saved?'<div>A &nbsp;'+formula(S.saved)+'</div><div>B &nbsp;'+formula(S.moves)+'</div><strong>'+
      (eq(product(S.saved),S.current)?'Same endpoint':'Different endpoints')+'</strong>':
      '<span class="caption">Word</span> '+formula(S.moves);
    $('#calculation').scrollLeft=$('#calculation').scrollWidth;
    $('[data-action="undo"]').disabled=!S.moves.length;
    $('[data-action="replay"]').disabled=!S.moves.length;
    $('[data-action="compare"]').innerHTML=icon('compare',17)+(S.saved?'End comparison':'Compare paths');
    $$('#board button').forEach(el=>el.setAttribute('aria-current',el.dataset.move===key(S.current)));
    $('#live').textContent=describe(S.current);
  }
  function render(){nav();status();summary();relations();scenes()}
  function apply(moves){
    queue.push(...moves);
    if(!busy)run();
  }
  function run(){
    if(!queue.length){busy=false;return}
    busy=true;
    const move=queue.shift(),token=version;
    if(move==='home'){
      S.current=one;S.moves=[];S.last=null;S.graph.pan=S.strip.pan=0;status();scenes();run();return;
    }
    const start=performance.now(),duration=reduced.matches?0:queue.length>8?130:Math.min(1050,530+Math.abs(move.n)*74);
    function tick(now){
      if(token!==version)return;
      const u=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
      if(u<1){
        frame={move,q:(1-Math.cos(Math.PI*u))/2};
        scenes();requestAnimationFrame(tick);return;
      }
      frame=null;S.current=mul(S.current,move);S.moves.push(move);S.last=move;
      fit();status();if(S.relation)relations();scenes();run();
    }
    tick(start);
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
    open('Reading order','<div class="reading-guide"><p>Which move comes first in '+word([h,t],false)+'? Follow the pair numbered 0 in '+math(fri(1))+'.</p>'+
      example(false)+example(true)+
      '<p>The pair ends one step to the right in the first example and one step to the left in the second.</p>'+
      '<p>Choose a convention above. Your current picture stays in place. The app rewrites your moves in the chosen order.</p></div>');
  }
  function display(){
    const checks=(rows)=>rows.map(([k,l])=>'<label><input type="checkbox" data-opt="'+k+'" '+(opts[k]?'checked':'')+'>'+l+'</label>').join('');
    const dropdown=(k,l,items)=>'<label>'+l+'<select data-opt="'+k+'">'+items.map(([val,text])=>'<option value="'+val+'" '+(opts[k]===val?'selected':'')+'>'+text+'</option>').join('')+'</select></label>';
    open('Display','<div class="options"><h3>Frieze</h3>'+
      checks([['numbers','Number motifs'],['shade','Two-tone shading'],['track','Track one motif'],['axes','Reflection axes'],['centers','Rotation centers'],['all','Include inactive axes and centers'],['period','Mark the subgroup period']])+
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
        list.some(a=>!S.A.has(a))?'That set contains a symmetry outside this group. Try Fri₁.':'';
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
  // Use a common, fixed grid for every picture. The labels travel with
  // their original motifs, so the two routes can be read without playback.
  function diagram(pair){
    const [a,b]=pair,same=eq(product(a),product(b));
    const triangle=same&&a.length===2&&b.length<=1;
    const square=same&&((a.length===2&&b.length===2)||(a.length===3&&b.length===1));
    const tw=square?366:236,th=148,dx=tw+96,dy=182;
    const columns=square?1:Math.max(2,a.length,b.length);
    const width=tw+dx*columns+8,height=th+(triangle?78:dy)+8;
    const start=[tw/2+4,th/2+4],at=(i,j)=>[start[0]+dx*i,start[1]+dy*j];
    const end=triangle?at(2,0):square?at(a.length===3?0:1,1):at(columns,0);
    const focus=pair[2]&&[1,3].includes(a[0].f)?a[0]:null;
    let tiles='',arrows='';
    const drawTile=([x,y],point)=>{
      const last=focus?(eq(point,one)?focus:point):null;
      const mini=strip({...S,current:point,last,pattern:false,diagram:true,view:'ambient',cosets:false,
        opts:{...opts,numbers:true,shade:true,track:false,axes:!square,centers:!square,all:false,period:false,motif:'book'},
        strip:{pan:0,zoom:(square?52:78)/138}},tw,th);
      tiles+='<svg class="tile" x="'+(x-tw/2)+'" y="'+(y-th/2)+'" width="'+tw+'" height="'+th+'" data-point="'+key(point)+'">'+mini+'</svg>';
    };
    function arrow(from,to,move,curve=false){
      const [x,y]=from,[u,v]=to,c=eq(move,one)?'#667983':col(move);
      const horizontal=y===v,sign=Math.sign(horizontal?u-x:v-y);
      const x1=x+(horizontal?sign*(tw/2+8):0),x2=u-(horizontal?sign*(tw/2+8):0);
      const y1=y+(horizontal?0:sign*58),y2=v-(horizontal?0:sign*58);
      let line='M'+x1+' '+y1+'L'+x2+' '+y2, angle=Math.atan2(y2-y1,x2-x1)*180/Math.PI;
      let tx=(x1+x2)/2+(horizontal?0:-22),ty=(y1+y2)/2+(horizontal?-20:0),ex=x2,ey=y2;
      if(curve){
        const bottom=height-4;
        ex=u;ey=v+th/2;
        line='M'+x+' '+ey+'C'+(x+80)+' '+bottom+' '+(u-80)+' '+bottom+' '+ex+' '+ey;
        angle=Math.atan2(ey-bottom,80)*180/Math.PI;
        tx=(x+u)/2;ty=ey+32;
      }
      const symbol=focus&&(move.f&1)?letters(Frieze.family(move),move.n):Draw.short(move);
      arrows+='<path d="'+line+'" fill="none" stroke="'+c+'" stroke-width="2.5"/>'+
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
          arrow(prev,pos,move,triangle&&route===routeB);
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
    const size=Math.min(width,Math.max(570,Math.round(width*.78)));
    return '<div class="routes"><svg class="diagram" viewBox="0 0 '+width+' '+height+'" style="max-width:'+width+'px;min-width:'+size+'px">'+tiles+arrows+'</svg></div>';
  }
  function relations(){
    const panel=$('#relations');
    panel.hidden=!S.relation;
    if(!S.relation){panel.innerHTML='';return}
    const list=examples(),pair=S.saved?[S.saved,S.moves]:list[S.relation-1];
    panel.innerHTML='<div class="row head"><h2>'+(S.saved?'Compare paths':'Relations')+'</h2><div class="flex">'+
      (pair[2]?'<label>i <input type="number" id="index" min="-10000" max="10000" value="'+S.index+'"></label>':'')+
      (!S.saved?action('both','Play both','play')+action('next','Next step'):'')+
      action('closeRelations','','close')+'</div></div>'+
      (S.saved?'':'<div class="flex equations">'+list.map(([a,b],i)=>'<button data-rel="'+(i+1)+'" '+pressed(S.relation===i+1)+'>'+format(a)+' = '+format(b)+'</button>').join('')+'</div>')+
      diagram(pair)+'<div class="path-controls"><button class="tint" data-play="0">'+icon('play',14)+format(pair[0])+'</button>'+
      '<span class="conclusion">'+(eq(product(pair[0]),product(pair[1]))?' = ':' ≠ ')+'</span><button class="tint" data-play="1">'+icon('play',14)+format(pair[1])+'</button></div>';
  }
  function play(which){
    const pair=S.saved?[S.saved,S.moves]:examples()[S.relation-1];
    const moves=which===2?[...pair[0],'home',...pair[1]]:pair[which];
    S.pattern=false;home();S.view='ambient';S.cosets=false;S.step=0;
    if(S.saved&&which===0)S.saved=pair[1];
    render();apply(moves);
  }
  const actions={
    reading,display,add:custom,close:()=>modal.close(),
    restore:()=>select(S.n),
    reset(){home();S.saved=null;S.step=0;render()},
    undo(){
      stop();S.moves.pop();S.current=product(S.moves);S.last=S.moves.at(-1);
      fit();status();relations();scenes();
    },
    replay(){const moves=S.moves;home();status();apply(moves)},
    compare(){
      if(S.saved){S.saved=null;S.relation=null}
      else{S.saved=S.moves;home();S.relation=1}
      render();
    },
    relations(){
      if(S.relation&&!S.saved)return actions.closeRelations();
      S.saved=null;S.relation=S.n===1?8:1;S.index=0;S.step=0;render();
    },
    closeRelations(){S.relation=null;S.saved=null;render()},
    both:()=>play(2),
    next(){
      if(busy)return;
      const [a,b]=examples()[S.relation-1],steps=[...a,'home',...b];
      if(!S.step||S.step>=steps.length){S.pattern=false;home();S.step=0;S.view='ambient';S.cosets=false;render()}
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
      open('Generated subgroup','<p class="big">'+math(presentation(H))+'</p>'+
        '<p>This presentation uses a standard generating set for the subgroup.</p>'+
        '<p>'+(H.d?'The shortest positive translation is '+math(ink(E(H.d)))+'.':'This finite group contains no nonidentity translations.')+'</p>'+
        '<p>'+[1,3].filter(f=>H.reps.has(f)).map(f=>{
          const a=H.reps.get(f);
          return (f===1?'Reflection axes ':'Rotation centers ')+math(letters(f===1?'ℓ':'p',H.d?Frieze.mod(a.n,H.d):a.n))+
          (H.d?' and every '+H.d+' index step'+(H.d===1?'':'s')+' in either direction.':'.');
        }).join('</p><p>')+'</p><p>The identity component consists of products of the selected generators and their inverses. The index counts all components, including those beyond the visible window.</p>');
    },
    help(){
      open('Using the frieze explorer','<p>Choose a group across the top. Click a switchboard key, a dashed line, a green center or the horizontal axis to apply a motion. The green and gold outline marks the tracked motif. Gold marks the current vertex.</p>'+
        '<p>Drag either diagram horizontally. Use − and + to zoom, and the home icon to recenter. Reset clears the path.</p>'+
        '<p>Check generators to draw their edges. View subgroup fades the other components. Subgroup only redraws the identity component on its own. Color cosets shows all components together.</p>'+
        '<p>Click a vertex to go there. Step by step uses a shortest path when available. Across components or for very long paths, it applies the net motion. Compare paths saves A and starts B at the identity.</p>'+
        '<p>Here '+math('h = h<sub>0</sub>, r = r<sub>0</sub>, v = g<sub>0</sub>')+' and '+math('g = g<sub>1</sub> = tv')+'. Indices and periods use the original grid of Fri₁, even in subgroups.</p>'+
        '<p>Use Display to number the motifs. Relations uses numbered book motifs on the same fixed grid throughout each diagram.</p><p>The word is read '+(opts.rtl?'right to left':'left to right')+'. Select the reading direction in the top bar to see both conventions. Shading and tracking are visual aids and do not define the symmetry group.</p>');
    },
    ideas(){
      open('Things to try',[
        ['curtains','Find the two cosets of ⟨g,h⟩','Remove t and v from Fri₁ and add g. The glide crosses the box with each step. Color cosets reveals two interlocking curtains. Turn it off to isolate the identity component.'],
        ['adjacent','Two neighboring mirrors','Try ⟨h₀, h₁⟩. Which translation do they generate?'],
        ['apart','Move the second mirror','Compare ⟨h₀, h₂⟩ with the previous example. What changes about the period and index?'],
        ['four','A finite subgroup','Start with ⟨h, v⟩. How many vertices can you reach?'],
        ['relation','Move a mirror','Compare hᵢ followed by t with a single reflection. Change i and play both paths.']
      ].map(([id,title,p])=>'<button class="idea" data-idea="'+id+'"><b>'+title+'</b><span>'+p+'</span></button>').join(''));
    }
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('button,[data-node],[data-move]');
    if(!b||b.disabled)return;
    const d=b.dataset;
    if(d.action)return actions[d.action]();
    if(d.reading){opts.rtl=d.reading==='rtl';modal.close();return render()}
    if(d.motif){opts.motif=d.motif;return render()}
    if(d.group)return select(+d.group);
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
      fit();return render();
    }
    if(d.zoom){
      const scene=S[b.parentNode.dataset.target];
      if(d.zoom==='home')scene.pan=scene===S.strip&&S.pattern?(S.H.X?.n||0)/2:0;
      else scene.zoom=Math.min(2,Math.max(.62,scene.zoom*(d.zoom==='in'?1.2:1/1.2)));
      return scenes();
    }
    if(d.rel){S.relation=+d.rel;S.step=0;return relations()}
    if(d.play!==undefined)return play(+d.play);
    if(d.idea){
      modal.close();
      if(d.idea==='curtains')return actions.curtains();
      if(d.idea==='relation'){select(1);S.relation=8;S.index=1;return render()}
      select(1,[h,d.idea==='four'?v:E(d.idea==='apart'?2:1,1)]);
      S.view='highlight';render();
    }
  });
  document.addEventListener('change',e=>{
    const el=e.target,k=el.dataset.opt;
    if(k){
      opts[k]=el.type==='checkbox'?el.checked:el.value==='true';
      render();
    }
    if(el.id==='index'){S.index=Math.min(10000,Math.max(-10000,Math.trunc(+el.value)));S.step=0;relations()}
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
      const P=S.view==='only'?S.H:S.A;
      if(which==='graph'&&!P.d)return;
      const dx=which==='strip'?138:P.X&&P.V?136:120;
      S[which].pan=drag.pan+(drag.x-e.clientX)/(dx*S[which].zoom);scenes();
    };
    el.onpointerup=el.onpointercancel=()=>drag=null;
    el.addEventListener('click',e=>{if(moved){e.stopPropagation();moved=false}},true);
    new ResizeObserver(()=>scenes()).observe(el);
  }
  select(1);
})();
