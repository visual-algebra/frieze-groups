  const icons={
    expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
    collapse:'<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
    bulb:'<path d="M9 18h6m-5 3h4M8 15a5 5 0 0 0-1.5-3 7 7 0 1 1 11 0 5 5 0 0 0-1.5 3Z"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.6 2.6 0 1 1 4.2 2.1Q12 12.4 12 14M12 17h.01"/>',
    home:'<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3Z"/>',
    graph:'<path d="m6 15 5-9m2 0 5 9M8 18h8"/><circle cx="12" cy="5" r="2.7"/><circle cx="5" cy="18" r="2.7"/><circle cx="19" cy="18" r="2.7"/>',
    grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
    sliders:'<path d="M3 7h4m5 0h9M3 17h10m5 0h3"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
    chevron:'<path d="m6 9 6 6 6-6"/>',
    undo:'<path d="M4 5v7h7M4 12a8 8 0 1 1 2.8 7"/>',
    play:'<path d="M6 4.5a1 1 0 0 1 1.5-.85L20 11.2a1 1 0 0 1 0 1.6L7.5 20.35A1 1 0 0 1 6 19.5Z"/>',
    compare:'<path d="M5 18v-6q0-6 6-6h9m-3-3 3 3-3 3M5 11q0 6 6 6h9m-3-3 3 3-3 3"/><circle cx="5" cy="19" r="2" fill="white"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    edit:'<path d="m4 15 12-12 5 5-12 12-6 1ZM14 5l5 5"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    reset:'<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7"/>',
    inverse:'<path d="M3 8h18m-5-5 5 5-5 5M21 16H3m5 5-5-5 5-5"/>'
  };
  const icon=(id,size=18)=>`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id]}</svg>`;

const Draw=(()=>{
  const {E,one,eq,key,inv,mul,sx,sy,mod,family,groups}=Frieze;
  const colors={t:'#ed2727',h:'#184eee',g:'#a536ee',v:'#f57a00',r:'#279715'};
  const col=a=>colors[family(a)],num=n=>String(n).replace('-','−');
  const math=s=>'<span class="math">'+s+'</span>';
  const letters=(l,n='',sup=false)=>'<i>'+l+'</i>'+(n===''?'':sup?'<sup>'+num(n)+'</sup>':'<sub>'+num(n)+'</sub>');
  const label=a=>eq(a,one)?'1':letters(family(a),a.f?a.n||'':a.n===1?'':a.n,!a.f);
  const short=a=>eq(a,Frieze.g)?letters('g'):eq(a,inv(Frieze.g))?letters('g',-1,true):label(a);
  const ink=a=>'<span style="color:color-mix(in srgb,'+col(a)+' 85%,black)">'+short(a)+'</span>';
  const word=(arr,rtl,paint=ink)=>math((rtl?[...arr].reverse():arr).map(a=>paint(a)).join(' ')||'1');
  // A distinct second color separates two generators of the same family.
  function generatorColor(S,a){
    const pair=S.line;
    if(pair&&pair.first.f===pair.second.f&&eq(a,pair.second))return '#008574';
    if(!S.H.X&&S.H.gens.length===2&&S.H.gens.every(b=>b.f===0)&&
      Math.abs(a.n)===Math.abs(S.H.gens[1].n))return '#008574';
    return col(a);
  }
  function generatorName(S,a){
    return S.line&&(a.f&1)?letters(family(a),a.n):short(a);
  }
  const generatorInk=(S,a)=>'<span style="color:'+generatorColor(S,a)+'">'+generatorName(S,a)+'</span>';
  const frz=n=>'Frz<sub>'+n+'</sub>';
  const abstract=A=>!A.type?A.size===4?letters('V',4):letters('C',A.size):
    (A.type<5?letters('D','∞'):letters('C','∞'))+([1,5].includes(A.type)?' × '+letters('C',2):'');
  function presentation(A){
    const [b,x,z]=[A.B,A.X,A.V].map(a=>a?ink(a):'');
    const square=a=>a+'<sup>2</sup>';
    const rel=[];
    if(x||z)rel.push([x,z].filter(Boolean).map(square).join(' = ')+' = 1');
    if(x&&z)rel.push(x+z+' = '+z+x);
    if(b&&z)rel.push(b+z+' = '+z+b);
    if(b&&x)rel.push(b+x+b+' = '+x);
    return '⟨'+(A.basis.map(ink).join(', ')||'1')+(rel.length?' &nbsp;|&nbsp; '+rel.join(', &nbsp; '):'')+'⟩';
  }
  function text(x,y,l,n='',sup=false,size=17,fill='currentColor'){
    return '<text x="'+x+'" y="'+(y+.31*size)+'" text-anchor="middle" font-size="'+size+'" fill="'+fill+'"><tspan class="mi">'+l+'</tspan>'+(n===''?'':'<tspan dy="'+(sup?-.42:.24)*size+'" font-size="72%">'+num(n)+'</tspan>')+'</text>';
  }
  function svg(w,h,content){
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="100%" height="100%">'+content+'</svg>';
  }
  function button(a,name,inside,attr='move'){
    return '<g role="button" tabindex="0" aria-label="'+name+'" data-'+attr+'="'+key(a)+'"><title>'+name+'</title>'+inside+'</g>';
  }
  const descriptions={t:'Translate by ',h:'Reflect across ℓ',v:'Flip top and bottom',g:'Glide by ',r:'Half-turn about p'};
  const describe=a=>eq(a,one)?'Identity':descriptions[family(a)]+(eq(a,Frieze.v)?'':num(a.n));
  const paths={
    diamond:'M0 0L17 -23L0 -46L-17 -23Z',
    crescent:'M-10 -1C24 -2 24 -44 -10 -45C4 -36 4 -10 -10 -1Z',
    F:'M-10 -3V-41H13V-33H-2V-25H10V-17H-2V-3Z',
    foot:'M4 -2C-4 0 -5 -6 -3 -12C0 -20 -15 -16 -14 -27C-13 -36 2 -34 10 -25C15 -19 8 -15 10 -9C11 -5 9 -2 4 -2ZM-15 -39a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M-4 -40a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0M4 -37a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M10 -33a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0M14 -28a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0'
  };
  // Enumerate only the part of a group inside a given translation window.
  function windowOf(A,left,right,visit){
    for(const a of A.reps.values()){
      if(!A.d){if(a.n>=left&&a.n<=right)visit(a);continue}
      for(let n=Math.ceil((left-a.n)/A.d)*A.d+a.n;n<=right;n+=A.d)visit(E(n,a.f));
    }
  }
  function motif(A,mode){
    const diamond=mode==='book'&&A.reps.has(1);
    return {shape:mode==='book'?diamond?'diamond':'crescent':mode,
      offset:(A.X?.n||0)/2+(mode==='book'||!A.X?0:.205),
      };
  }
  function motifIcon(A,mode){
    const shape=motif(A,mode).shape;
    return '<svg width="18" height="22" viewBox="-20 -48 40 50" aria-hidden="true"><path d="'+paths[shape]+'" fill="#ff932c" stroke="#6c4219" stroke-width="1.9"/></svg>';
  }
  function mark(shape,x,y,a,fill,scale,tracked,number){
    const moon=shape==='crescent', cx=moon?8:shape==='F'?-6:shape==='foot'?-2:5;
    const border=tracked?'<path d="'+paths[shape]+'" stroke="#10584f" stroke-linejoin="round" stroke-width="7" fill="none"/>'+
      '<path d="'+paths[shape]+'" stroke="#ffdf65" stroke-linejoin="round" stroke-width="4" fill="none"/>':'';
    const dot=tracked&&number===null?'<circle cx="'+cx+'" cy="-23" r="3.5" fill="#073c38" stroke="white" stroke-width="1.1"/>':'';
    let digit='';
    if(number!==null){
      const str=num(number),size=Math.min(15,(moon?24:34)/str.length);
      const offset=moon?8:0;
      const outline=shape==='F'||shape==='foot'?' stroke="#fff3d1" stroke-width="2.1" paint-order="stroke"':'';
      const width=moon&&str.length>1?' textLength="'+12*scale+'" lengthAdjust="spacingAndGlyphs"':'';
      digit='<text class="motif-number" x="'+(x+offset*sx(a)*scale)+'" y="'+(y-sy(a)*23*scale)+'" font-size="'+size*scale+'" text-anchor="middle" dominant-baseline="central" fill="#241906"'+outline+width+'>'+str+'</text>';
    }
    return '<g transform="translate('+x+' '+y+') scale('+sx(a)*scale+' '+sy(a)*scale+')">'+border+
      '<path d="'+paths[shape]+'" fill="'+fill+'" stroke="#643910" stroke-linejoin="round" stroke-width="1.15"/>'+dot+'</g>'+digit;
  }
  // A fixed reference grid is distinct from the moving numbered pieces.
  // Draw the two parts of each dashed line around the printed numbers.
  function references(P,frame,px,w,h){
    const mid=h/2,spacing=px(1)-px(0);
    const marks=new Map([[0,{n:0,f:P.has(Frieze.h)?1:P.has(Frieze.r)?3:0,color:'#536875'}]]);
    for(const a of [frame.inner,frame.outer]){
      if(!a||!(a.f&1))continue;
      marks.set(a.n,{...a,color:a===frame.outer?'#8b34c6':a.f===1?'#1745cf':'#158044'});
    }
    let back='',front='';
    for(let n=-Math.floor(w/spacing);n<=Math.floor(w/spacing);n++){
      const x=px(n/2);
      if(x<12||x>w-12)continue;
      const mark=marks.get(n);
      if(!mark){
        if(P.has(E(n,1)))back+='<path d="M'+x+' 26V'+(h-26)+'" stroke="#aab8c2" stroke-dasharray="2 4"/>';
        if(P.has(E(n,3)))front+='<circle cx="'+x+'" cy="'+mid+'" r="2.7" fill="#61757e"/>';
        continue;
      }
      const {color,f}=mark;
      const guide='M'+x+' 23V'+(mid-34)+' M'+x+' '+(mid-13)+'V'+(mid+13)+' M'+x+' '+(mid+34)+'V'+(h-23);
      const line='<path d="'+guide+'" stroke="'+color+'" stroke-width="2" stroke-dasharray="5 3"/>';
      const title=f?text(x,13,f===1?'ℓ':'p',n,false,18,color):text(x,13,'0','',false,16,color);
      const center='<circle cx="'+x+'" cy="'+mid+'" r="'+(f===3?5:3.6)+'" fill="'+color+'" stroke="white" stroke-width="1.3"/>';
      front+='<g class="reference" data-axis="'+n+'">'+title+line+center+'</g>';
    }
    return {back,front};
  }
  function strip(S,w,h,anim=null,mini=false){
    const {A,H,opts:o}=S, P=S.pattern?H:A;
    const U=mini?34:S.strip.zoom*138, mid=h/2,scale=mini?.36:S.diagram?1.04:Math.min(1.22,U/78,(h-52)/92);
    const center=mini?S.miniCenter||0:S.strip.pan, ox=w/2-center*U;
    const {shape,offset}=motif(P,o.motif);
    const base=S.current, range=w/U/2+1.5;
    let fixed='',axes='',points='',art='',guide='', transform='';
    const px=n=>ox+n*U;
    const show=S.view!=='ambient'||S.cosets;
    const fade=a=>show&&!H.has(a)&&!S.pattern;
    const clickable=a=>!S.diagram&&P.has(a)&&(S.view!=='only'||H.has(a));
    const gray='#8b9da5';
    const cur=anim?.move||S.last;
    const track=!S.sample&&(mini||o.track);
    let extra=0;
    if(anim){
      const {move:a,q}=anim, pivot=px(a.n/2), c=Math.cos(q*Math.PI);
      if(a.f===3)transform='translate('+pivot+' '+mid+') rotate('+(-180*q)+') translate('+(-pivot)+' '+(-mid)+')';
      else if(a.f===1)transform='translate('+pivot+' 0) scale('+c+' 1) translate('+(-pivot)+' 0)';
      else transform='translate('+(a.n*U*q)+' '+mid+') scale(1 '+(a.f===2?c:1)+') translate(0 '+(-mid)+')';
      extra=Math.min(36,Math.abs(a.n)+2*Math.abs(center)+2);
    }
    if(S.reference){
      const grid=references(P,S.reference,px,w,h);
      axes=grid.back;
      points=grid.front;
    }else if(!mini){
      for(let n=Math.floor((center-range)*2);n<=(center+range)*2;n++){
        const x=px(n/2),a=E(n,1),b=E(n,3);
        if(S.diagram&&(x<12||x>w-12))continue;
        const active=a=>cur&&eq(cur,a)||!cur&&!a.n;
        if(o.axes&&(P.has(a)||o.all)){
          const color=P.has(a)?S.line&&H.gens.some(b=>eq(b,a))?generatorColor(S,a):active(a)?colors.h:'#405e76':gray;
          const axis='<path d="M'+x+' 29V'+(h-29)+'" stroke="'+color+'" stroke-width="'+(active(a)?2:1.15)+'" stroke-dasharray="'+(active(a)?'6 4':'2.5 4')+'"/>'+text(x,16,'ℓ',n,false,17,color)+
            '<path d="M'+x+' 2V'+(h-31)+'" stroke="transparent" stroke-width="25"/>';
          axes+='<g opacity="'+(fade(a)?.4:P.has(a)?1:.4)+'">'+(clickable(a)?button(a,describe(a),axis):axis)+'</g>';
        }
        if(o.centers&&(P.has(b)||o.all)){
          const color=P.has(b)?active(b)?'#188509':'#455e65':gray;
          const dot='<circle cx="'+x+'" cy="'+mid+'" r="'+(active(b)?4.9:3.7)+'" fill="'+color+'" stroke="white" stroke-width="1.3"/>'+text(x,h-15,'p',n,false,16,color)+
            '<circle cx="'+x+'" cy="'+mid+'" r="12" fill="transparent"/><rect x="'+(x-16)+'" y="'+(h-29)+'" width="32" height="28" fill="transparent"/>';
          points+='<g opacity="'+(fade(b)?.4:P.has(b)?1:.4)+'">'+(clickable(b)?button(b,describe(b),dot):dot)+'</g>';
        }
      }
      if(o.period&&H.d){
        const n=Math.floor(center/H.d)*H.d,y=h-3;
        guide='<path d="M'+px(n)+' '+(y-6)+'v6h'+H.d*U+'v-6" stroke="'+colors.t+'" fill="none" stroke-width="2"/>';
      }
    }
    const left=center-range-extra,right=center+range+extra;
    // Enumerate image positions, then recover the original tile with the inverse action.
    windowOf(P,left-Math.abs(offset),right+Math.abs(offset),a=>{
      const u=a.n+sx(a)*offset;
      if(u<left||u>right)return;
      const src=mul(a,inv(base));
      if(shape==='diamond'&&sx(src)<0)return;
      const on=track&&eq(src,one);
      const visible=!show||S.pattern||H.has(src)||(shape==='diamond'&&H.has(mul(P.X,src)));
      // Labels belong to the original column. Both rows share its number.
      const number=!mini&&o.numbers?src.n-(src.f&1)*(P.X?.n||0):null;
      const blue=S.highlight!==undefined&&Math.abs(number-S.highlight)<=.5;
      const light=o.shade&&sy(src)===-1;
      const fill=blue?(light?'#d7e4ff':'#91bcff'):(light?'#ffbf80':'#ff8000');
      const glyph=mark(shape,px(u),mid,a,fill,scale,on,number);
      art+=visible?glyph:'<g opacity=".29">'+glyph+'</g>';
    });
    const line='<path d="M0 '+mid+'H'+w+'" stroke="'+(cur&&cur.f===2?colors.v:'#52666c')+'" stroke-width="'+(mini?1:1.6)+'"/>';
    fixed+=!mini&&P.V&&clickable(P.V)?button(P.V,describe(P.V),line+'<path d="M0 '+mid+'H'+w+'" stroke="transparent" stroke-width="12"/>'):line;
    return svg(w,h,axes+fixed+'<g pointer-events="none" transform="'+transform+'">'+art+'</g>'+points+guide);
  }
  function nodeLabel(a,A,words,rtl){
    if(!words)return label(a);
    const {k,i,j}=A.coords(a),items=[];
    if(k){
      const b=A.B;
      const generator=b.n===1?family(b):'('+label(b)+')';
      items.push((b.n===1?'<i>'+generator+'</i>':generator)+(k===1?'':'<sup>'+num(k)+'</sup>'));
    }
    if(i)items.push(label(A.X));
    if(j)items.push(label(A.V));
    return (rtl?items.reverse():items).join('')||'1';
  }
  const palette=['#9ae0cf','#fbbacc','#bad2ff','#ffda88','#ddc2fc','#bddf83','#a6e5ff','#ffc494'];
  // h and v already run along the sides of a box. When r replaces one
  // of them, swap the two corners opposite the unchanged side.
  function crossedBox(H){
    if(H.type!==1||H.gens.length!==3||!H.gens.some(a=>!a.f))return null;
    const turn=H.gens.find(a=>a.f===3);
    if(!turn)return null;
    if(H.gens.some(a=>eq(a,Frieze.v)))return {turn,swap:'bottom'};
    if(H.gens.some(a=>eq(a,E(turn.n,1))))return {turn,swap:'back'};
    return null;
  }
  function layout(S,w){
    const P=S.view==='only'?S.H:S.A;
    const line=(P===S.H||S.H.indexIn(P)===1)?S.line:null;
    const box=P.X&&P.V,arrange=S.rearrange&&crossedBox(S.H);
    // A shifted h_i or r_i moves both reversing rows by the same amount.
    const offset=arrange?(arrange.turn.n-P.X.n)/P.step:0;
    function coords(a){
      const {k,i,j}=P.coords(a);
      if(!arrange)return {k,i,j};
      return {k:k+i*offset,i:arrange.swap==='back'?i^j:i,j:arrange.swap==='bottom'?j^i:j};
    }
    const at=(k,i,j)=>P.at(k-i*offset,i,j);
    const coordinate=line?line.coordinate:a=>coords(a).k;
    let spacing=line?114:box?136:120,center=S.graph.pan;
    if(S.trace&&w){
      const xs=[0];
      for(const {points,available} of S.trace)if(available)for(const a of points)xs.push(coordinate(a));
      const min=Math.min(...xs),max=Math.max(...xs);
      center+=(min+max)/2;
      const span=max-min+(box?.4:0);
      if(span)spacing=Math.min(spacing,Math.max(52,(w-105)/span));
    }
    return {P,line,dx:spacing*S.graph.zoom,coordinate,coords,at,center};
  }
  function alternatingWord(S,index){
    if(!index)return '1';
    const length=Math.abs(index),pairs=Math.floor(length/2);
    let {first,second}=S.line;
    if((index<0)!==(S.opts.rtl&&length%2===0))[first,second]=[second,first];
    const a=generatorInk(S,first),b=generatorInk(S,second);
    const even=pairs>2?'('+a+b+')<sup>'+pairs+'</sup>':(a+b).repeat(pairs);
    return even+(length%2?a:'');
  }
  // These are actions between corners, independent of which edges
  // generate the background graph. Keep inverse traversals distinct.
  function tracePaths(S,position,w,h,radius,dx){
    const nodes=new Set(),chosen=S.trace[S.side];
    const start=chosen?.from||one,end=chosen?.to||S.trace[1].to;
    let lines='',labels='';
    const visible=S.trace.filter((p,i)=>p.available&&(!S.hideAnswer||i<2));
    for(const [i,p] of S.trace.entries()){
      if(!visible.includes(p)||(chosen&&chosen!==p))continue;
      const {from,to,move}=p,direct=i===3,color=direct?'#8b34c6':col(move);
      nodes.add(key(from));nodes.add(key(to));
      const a=position(from),b=position(to),x=b.x-a.x,y=b.y-a.y,len=Math.hypot(x,y);
      if(!len||Math.max(a.x,b.x)<0||Math.min(a.x,b.x)>w)continue;
      const same=visible.filter(q=>eq(q.from,from)&&eq(q.to,to)||eq(q.to,from)&&eq(q.from,to));
      const horizontal=Math.abs(y)<1;
      let bend=0,sideways=0;
      if(same.length>1){
        const gap=(same.indexOf(p)-(same.length-1)/2)*36;
        if(Math.abs(x)<Math.abs(y))sideways=gap;
        else bend=gap;
      }
      else if(horizontal&&len>1.4*dx)bend=(i===0||i===1?-1:1)*Math.min(62,a.y-12,h-a.y-12);
      else if(!horizontal&&Math.abs(x)>dx*1.25)bend=direct?0:-24;
      const mx=(a.x+b.x)/2+sideways,my=(a.y+b.y)/2+bend;
      const cx=mx+sideways,cy=my+bend;
      const angle=Math.atan2(b.y-cy,b.x-cx),u=Math.cos(angle),v=Math.sin(angle);
      const ex=b.x-u*(radius+2),ey=b.y-v*(radius+2);
      const d='M'+a.x+' '+a.y+'Q'+cx+' '+cy+' '+(ex-u*7)+' '+(ey-v*7);
      const id=key(from)+'/'+key(to);
      lines+='<g class="path-edge" data-edge="'+id+'"><path d="'+d+'" fill="none" stroke="white" stroke-width="7"/>'+
        '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="3.4" '+(direct?'class="direct-path" stroke-dasharray="7 5"':'')+'/>'+
        '<path d="M0 0L-12 -6V6Z" fill="'+color+'" transform="translate('+ex+' '+ey+') rotate('+angle*180/Math.PI+')"/></g>';
      const symbol=move.f&1?letters(family(move),move.n):short(move);
      const diagonal=direct&&!horizontal&&Math.abs(x)>dx*1.25;
      const lx=same.length>1&&!horizontal?mx:diagonal?a.x+x*.30:horizontal?mx:mx+(direct?-21:21);
      const ly=diagonal?a.y+y*.30+Math.sign(y)*21:horizontal?my+(bend>0||(!bend&&i===2)?17:-17):my-(i===1&&same.length===1?15:0);
      labels+='<foreignObject x="'+(lx-48)+'" y="'+(Math.min(h-14,Math.max(14,ly))-14)+'" width="96" height="28"><div class="trace-label" style="color:'+color+'">'+math(symbol)+'</div></foreignObject>';
    }
    return {nodes,start,end,overlay:'<g pointer-events="none">'+lines+labels+'</g>'};
  }
  function graph(S,w,h,anim){
    const {A,H,opts:o}=S,{P,line:chain,dx,coords,at,center}=layout(S,w);
    if(S.trace)anim=null;
    const box=P.X&&P.V, zoom=S.graph.zoom;
    const depth=box?Math.min(Math.max(dx*.38,Math.min(32,dx/2)),h*.21):0;
    const dy=Math.min(h-68-depth,124*zoom),top=(h-(P.X||P.V?dy:0)+depth)/2;
    const position=a=>{
      if(chain)return {x:w/2+(chain.coordinate(a)-center)*dx,y:h/2-6};
      const {k,i,j}=coords(a);
      return {x:w/2+(k-center)*dx+(j-.5)*depth,y:top+dy*(P.X?i:j)-depth*j};
    };
    const scale=Math.min(1,zoom*1.2,box?depth/32:dx/62),radius=(box?20:21)*scale;
    const trace=S.trace?tracePaths(S,position,w,h,radius,dx):null;
    const half=w/2/dx+1,vertices=[];
    for(let k=P.d?Math.ceil(center-half):0;k<=(P.d?center+half:0);k++){
      if(chain)vertices.push(chain.at(k));
      else for(let i=0;i<=Number(!!P.X);i++)for(let j=0;j<=Number(!!P.V);j++)vertices.push(at(k,i,j));
    }
    let bands='',nodes='',faded='',hint='';
    // Paint each plane in depth order, even after a row swap. The lit
    // paths get their own layers above the faded background.
    const layers=['','',''];
    const selected=S.view==='highlight'&&!S.cosets;
    const cosets=new Map([[key(one),0]]);
    if(S.cosets&&H.indexIn(A)<=palette.length){
      windowOf(A,0,H.d-1,a=>{
        const id=key(H.coset(a));
        if(!cosets.has(id))cosets.set(id,cosets.size);
      });
    }
    const cosetColor=a=>{
      const c=H.coset(a);
      if(cosets.has(key(c)))return palette[cosets.get(key(c))];
      return palette[1+mod((c.n-1)+3*c.f,7)];
    };
    const trail=new Set();
    let prev=one;
    for(const move of trace?[]:S.moves){
      const next=mul(prev,move);
      trail.add(key(prev)+'/'+key(next));trail.add(key(next)+'/'+key(prev));prev=next;
    }
    const moves=[...H.gens];
    const currentMove=anim?.move;
    if(currentMove&&P.has(currentMove)&&!moves.some(a=>eq(a,currentMove)||eq(a,inv(currentMove))))moves.push(currentMove);
    // Also include incoming edges whose sources are outside the viewport.
    const visible=new Set(vertices.map(key)),sources=new Map(vertices.map(a=>[key(a),a]));
    for(const c of vertices)for(const b of moves){
      const a=mul(c,inv(b));sources.set(key(a),a);
    }
    for(const a of sources.values()){
      const {x,y}=position(a), member=H.has(a), dim=selected&&!member;
      const tint=S.cosets?cosetColor(a):selected&&member?palette[0]:'#dfe1e3';
      const opacity=dim?.28:1;
      for(const [index,b] of moves.entries()){
        const c=mul(a,b);
        if(!visible.has(key(a))&&!visible.has(key(c)))continue;
        const end=position(c),tx=end.x-x,ty=end.y-y;
        if(eq(inv(b),b)&&(tx<0||!tx&&ty<0))continue;
        if(!tx&&!ty)continue;
        const directed=!eq(b,inv(b));
        const id=key(a)+'/'+key(c);
        const seen=trail.has(id);
        const live=currentMove&&(eq(a,S.current)&&eq(b,currentMove)||eq(c,S.current)&&eq(inv(b),currentMove));
        if(index>=H.gens.length&&!live)continue;
        const color=generatorColor(S,b), sw=live?5:seen?3.8:chain?3.3:2.55;
        // Long jumps have their own arched track above/below the row.
        const long=Math.abs(tx)>dx*1.52;
        const arc=long&&!P.X&&!P.V&&H.gens.length===2;
        const bend=arc?(index?1:-1)*Math.min(h-28,124):long?(y<h/2?-1:1)*Math.min(2*Math.min(y-4,h-y-4),52+12*(index%3)):0;
        const mx=(x+end.x)/2,my=(y+end.y+bend)/2;
        const d='M'+x+' '+y+'Q'+mx+' '+(my+bend/2)+' '+end.x+' '+end.y;
        const line=(stroke,width)=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linecap="round"/>';
        if(!trace&&(S.cosets||selected&&member))bands+=line(tint,14);
        const angle=Math.atan2(ty,tx)*180/Math.PI;
        // Offset opposing glides so the arrowheads don't collide at a crossing.
        const shift=ty&&directed&&!long?(Math.abs(tx)>dx?.21:.16):0;
        const arrow=directed?'<path transform="translate('+(mx+tx*shift)+' '+(my+ty*shift)+') rotate('+angle+')" d="M-5 -5.5L7 0L-5 5.5Z" fill="'+color+'"/>':'';
        let body=line('white',sw+3.5)+line(color,sw)+arrow;
        if(chain||long||moves.filter(m=>family(m)===family(b)).length>1)
          body+='<foreignObject x="'+(mx-25)+'" y="'+(my+(arc?(bend<0?-25:3):bend<0?3:-25))+'" width="50" height="22"><div class="edge-name" style="color:'+color+'">'+math(generatorName(S,b))+'</div></foreignObject>';
        const layer=box?2-coords(a).j-coords(c).j:1;
        if(live){
          layers[layer]+=line('#ffd35c',10)+body;
          const p=eq(a,S.current)?anim.q:1-anim.q;
          hint='<circle cx="'+(x+p*tx)+'" cy="'+(y+p*ty+2*p*(1-p)*bend)+'" r="7" fill="#ffce27" stroke="#76550a" stroke-width="1.5"/>';
        }
        else layers[layer]+='<g opacity="'+(trace?.2:opacity)+'">'+body+'</g>';
      }
      if(!visible.has(key(a)))continue;
      const onPath=trace?.nodes.has(key(a)),masked=trace&&S.hideAnswer&&eq(a,S.trace[3].to);
      const active=trace?onPath&&eq(a,trace.start):eq(S.current,a),saved=S.saved&&eq(Frieze.product(S.saved),a);
      const goal=onPath&&eq(a,trace.end);
      const reduced=chain?alternatingWord(S,chain.coordinate(a)):'';
      const geometric=chain?generatorName(S,a):label(a);
      const title=masked?'?':chain?(o.words?reduced:geometric):nodeLabel(a,P,o.words,o.rtl);

      const wide=title.replace(/<[^>]+>/g,'').length;
      const size=Math.max(10,Math.min(20,58/wide))*scale;
      const fill=active?'#fff4bd':goal?'#f3e9ff':onPath?'white':tint;
      const border=active?'#e9ac00':goal?'#8b34c6':saved?'#08695f':onPath?'#405d6f':eq(a,one)?'#226a60':'#8398a5';
      const circle='<circle class="hit" r="'+radius+'" fill="'+fill+'" stroke="'+border+'" stroke-width="'+(active||saved||goal?3:onPath?2:1.3)+'"/>';
      const badge=saved||active&&S.saved?'<text x="17" y="-16" font-size="13" fill="#08695f">'+(saved&&active?'A=B':saved?'A':'B')+'</text>':'';
      const secondLabel=chain&&!masked&&Math.abs(chain.coordinate(a))>=2?
        '<foreignObject x="'+(-dx/2)+'" y="27" width="'+dx+'" height="32" pointer-events="none"><div class="node-label reduced" style="font-size:'+Math.min(18,dx/6)+'px">'+math(o.words?geometric:reduced)+'</div></foreignObject>':'';
      const content=circle+'<foreignObject x="-40" y="-17" width="80" height="34" pointer-events="none"><div class="node-label" style="font-size:'+size+'px">'+math(title)+'</div></foreignObject>'+badge+secondLabel;
      const intensity=trace?(onPath?1:.28):active?1:opacity;
      const node='<g transform="translate('+x+' '+y+')" opacity="'+intensity+'">'+button(a,masked?'Hidden result':describe(a),content,'node')+'</g>';
      if(trace&&!onPath)faded+=node;else nodes+=node;
    }
    return svg(w,h,bands+layers.join('')+faded+(trace?.overlay||'')+nodes+hint);
  }
  return {motifIcon,col,num,math,letters,label,short,ink,word,frz,abstract,presentation,strip,graph,describe,layout,crossedBox,generatorName,generatorColor,generatorInk};
})();
