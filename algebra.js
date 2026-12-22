// Units are the period of Fri_1.  The bits in f reverse x and y respectively.
// Products store actions in time order, independently of word display order.
const Frieze = (() => {
  const E=(n=0,f=0)=>({n,f}), one=E(), t=E(1), h=E(0,1), v=E(0,2), r=E(0,3), g=E(1,2);
  const sx=a=>a.f&1?-1:1, sy=a=>a.f&2?-1:1;
  const key=a=>a.n+':'+a.f, decode=s=>E(...s.split(':').map(Number));
  const eq=(a,b)=>a.f===b.f&&a.n===b.n;
  const mul=(a,b)=>E(sx(b)*a.n+b.n,a.f^b.f), inv=a=>E(-sx(a)*a.n,a.f);
  const product=word=>word.reduce(mul,one);
  const mod=(a,b)=>b?((a%b)+b)%b:a;
  function gcd(a,b){while(b)[a,b]=[b,a%b];return Math.abs(a)}
  const family=a=>['t','h',a.n?'g':'v','r'][a.f];
  const iuc=['','p2mm','p2mg','p1m1','p211','p11m','p11g','p111'];
  const defaults=[[],[t,h,v],[g,h],[t,h],[t,r],[t,v],[g],[t]];
  const choices=[[],[t,h,v,r,g],[g,h,E(1,3),E(2)],[t,h,E(1,1)],[t,r,E(1,3)],[t,v,g],[g,E(2)],[t,E(2)]];
  // A subgroup has at most four fibers over the sign group. A spanning tree
  // gives a representative for each. Each non-tree edge yields a translation.
  // Their gcd generates the entire kernel, even for widely spaced generators.
  function subgroup(gens) {
    const reps=new Map([[0,one]]);
    let d=0;
    for(const a of reps.values())for(const b of gens){
      const c=mul(a,b);
      if(!reps.has(c.f))reps.set(c.f,c);
      else d=gcd(d,c.n-reps.get(c.f).n);
    }
    const has=a=>reps.has(a.f)&&mod(a.n-reps.get(a.f).n,d)===0;
    const size=d?Infinity:reps.size;
    const V=has(v)?v:null;
    const glide=reps.has(2)&&!V;
    const type=!d?0:reps.has(1)?V?1:glide?2:3:reps.has(3)?4:V?5:glide?6:7;
    const step=glide?d/2:d;
    const B=d?E(step,glide?2:0):null;
    const reverse=reps.get(1)||reps.get(3);
    let X=null;
    if(reverse){
      let n=mod(reverse.n,d);
      if(d&&n>d/2)n-=d;
      X=E(n,reverse.f);
    }
    const basis=[B,X,V].filter(Boolean);
    const indexIn=A=>!d?A.size/size:d*A.reps.size/(A.d*reps.size);
    // Canonical left coset aH, i.e. a connected component for right moves.
    function coset(a){
      let best=a;
      for(const b of reps.values())if((a.f^b.f)<best.f)best=mul(a,b);
      return E(mod(best.n,d),best.f);
    }
    // a = B^k X^i V^j. This is also the box/ladder coordinate system.
    function coords(a){
      const i=a.f&1,k=d?(i?X.n-a.n:a.n)/step:0;
      const j=V?((a.f^(i?X.f:0))>>1):0;
      return {k,i,j};
    }
    function at(k,i=0,j=0){
      let a=E(k*step,glide&&k%2?2:0);
      if(i)a=mul(a,X);
      return j?mul(a,V):a;
    }
    return {gens,reps,d,step,size,type,B,X,V,basis,has,indexIn,coset,coords,at};
  }
  const groups=defaults.map(subgroup);
  // For two distinct reversing involutions a,b, ab steps to the right.
  // Even vertices are (ab)^k and odd vertices are (ab)^k a.
  function alternatingLine(H){
    if(H.gens.length!==2||!H.d||!H.gens.every(a=>a.f&1))return null;
    const [first,second]=[...H.gens].sort((a,b)=>a.n-b.n);
    const step=mul(first,second);
    const coordinate=a=>a.f&1?2*((first.n-a.n)/step.n)+1:2*a.n/step.n;
    function at(index){
      const k=Math.floor(index/2);
      const even=E(k*step.n,k%2?step.f:0);
      return index%2?mul(even,first):even;
    }
    return {first,second,step,coordinate,at};
  }
  // Keep the written expression x y x⁻¹ fixed. Playback always consumes
  // moves in time order, so right-to-left composition starts with x⁻¹.
  function conjugation(x,y,rtl=false){
    const moves=rtl?[inv(x),y,x]:[x,y,inv(x)];
    return [moves,[product(moves)]];
  }
  // Resolve each arrow of the square into edges of the selected Cayley
  // graph. In particular the conjugate need not itself be a generator.
  function conjugationPaths([moves,[result]],H){
    const first=moves[0],second=mul(first,moves[1]);
    return [...moves,result].map((move,i)=>{
      const from=[one,first,second,one][i],to=mul(from,move);
      // Prefer h t^j (or r t^j) for the direct side when shortest paths
      // tie. This separates it from the initial translation in the square.
      const gens=i===3?[...H.gens].sort((a,b)=>(b.f&1)-(a.f&1)):H.gens;
      const steps=path(from,to,gens),points=[from];
      if(steps)for(const step of steps)points.push(mul(points.at(-1),step));
      return {from,to,move,steps,points};
    });
  }
  function conjugationChoices(A){
    const mirrors=[h,E(1,1),r,E(1,3)].filter(A.has);
    const shifts=(A.has(t)?[t,inv(t),E(2),E(-2),g,inv(g)]:[g,inv(g),E(2),E(-2)]).filter(A.has);
    const central=A.V?[v]:[];
    const targets=A.X?[...mirrors,A.B,...central]:[...shifts,...central];
    if(A.type===1)targets.push(g);
    if(A.type===2)targets.splice(1,0,E(2,1));
    return {targets,by:[...shifts,...mirrors,...central]};
  }
  function parse(input){
    const s=input.trim().replace(/−/g,'-').replace(/[{}\s]/g,'');
    const m=/^([thgrv])([_^]?)([+-]?\d+)?$/.exec(s);
    if(!m||m[2]&&!m[3])return null;
    const [,l,op,num]=m, n=num===undefined?({t:1,g:1,h:0,r:0,v:0})[l]:Number(num);
    if(!Number.isSafeInteger(n)||Math.abs(n)>1e9||l==='v'&&num!==undefined)return null;
    if(op==='^'&&l!=='t')return l==='g'?E(n,n%2?2:0):null;
    return E(n,{t:0,h:1,r:3,v:2,g:2}[l]);
  }
  function path(from,to,gens,limit=6000){
    const target=mul(inv(from),to);
    if(eq(target,one))return [];
    if(!subgroup(gens).has(target))return null;
    const steps=[...new Map(gens.flatMap(a=>[a,inv(a)]).map(a=>[key(a),a])).values()];
    const q=[{point:one}],seen=new Set([key(one)]);
    for(const prev of q){
      for(const move of steps){
        const point=mul(prev.point,move),id=key(point);
        if(seen.has(id))continue;
        const entry={prev,move,point};
        if(eq(point,target)){
          const result=[];
          for(let p=entry;p.prev;p=p.prev)result.push(p.move);
          return result.reverse();
        }
        seen.add(id);q.push(entry);
        if(q.length>limit)return null;
      }
    }
    return null;
  }
  return {E,one,t,h,v,r,g,key,decode,eq,sx,sy,mul,product,inv,mod,family,iuc,defaults,choices,groups,subgroup,parse,path,conjugation,conjugationChoices,conjugationPaths,alternatingLine};
})();
if(typeof module!=='undefined')module.exports=Frieze;
