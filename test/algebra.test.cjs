const {test}=require('node:test');
const assert=require('node:assert/strict');
const {E,one,eq,key,t,h,v,g,r,mul,inv,sx,sy,product,groups,subgroup,choices,parse,path}=require('../algebra.js');
test('left-to-right motion and slide conventions',()=>{
  assert.deepEqual(mul(t,v),g);
  assert.deepEqual(mul(g,g),E(2));
  assert.deepEqual(product([t,h,t]),h);
  assert.deepEqual(product([g,h,g]),h);
  for(let n=-12;n<13;n++){
    assert.deepEqual(mul(E(n,1),t),E(n+1,1));
    assert.deepEqual(mul(E(n,3),t),E(n+1,3));
  }
  for(const a of choices.flat())for(const b of choices.flat()){
    const c=mul(a,b);
    assert.equal(sx(c)*5+c.n,sx(b)*(sx(a)*5+a.n)+b.n);
    assert.equal(sy(c),sy(a)*sy(b));
    assert.deepEqual(mul(a,inv(a)),one);
  }
});
test('classify all seven groups and the trivial group',()=>{
  groups.forEach((A,n)=>{
    assert.equal(A.type,n);
    assert.deepEqual(A.d,[0,1,2,1,1,1,2,1][n]);
    assert.equal(A.indexIn(groups[1]),[Infinity,1,2,2,2,2,4,4][n]);
    for(const b of choices[n])assert(A.has(b));
  });
});
test('custom inputs, nonprimitive translations and finite cases',()=>{
  assert.deepEqual(parse('h_{-17}'),E(-17,1));
  assert.deepEqual(parse('g^2'),E(2));
  assert.deepEqual(parse('g_2'),E(2,2));
  assert.deepEqual(parse('t^-5'),E(-5));
  for(const bad of ['v1','t^','h^2','<h>','t3.2','h_1x'])assert.equal(parse(bad),null);
  for(const n of [1,2,3,997,1000000]){
    const H=subgroup([h,E(n,1)]);
    assert.equal(H.type,3);
    assert.equal(H.d,n);
    assert.equal(H.indexIn(groups[1]),2*n);
  }
  assert.equal(subgroup([h,v]).size,4);
  assert.equal(subgroup([E(-4,1),E(-4,3)]).size,4);
  assert.equal(subgroup([E(11,1)]).size,2);
  assert.equal(subgroup([E(15,2),E(27,2)]).d,6);
  assert.deepEqual(path(one,t,[h,E(1,1)]),[h,E(1,1)]);
  assert.equal(path(one,t,[h,E(2,1)]),null);
});
test('box coordinates, group membership and cosets agree with bounded walks',()=>{
  const pool=[t,h,g,r,v,E(-1,1),E(2,3),E(3,2),E(4)];
  for(let mask=0;mask<1<<pool.length;mask++){
    const gens=pool.filter((a,i)=>mask>>i&1),H=subgroup(gens);
    const seen=new Map([[key(one),one]]);
    for(const a of seen.values()){
      for(const b of gens.flatMap(a=>[a,inv(a)])){
        const c=mul(a,b);
        if(Math.abs(c.n)<30)seen.set(key(c),c);
      }
    }
    const components=new Set();
    for(let n=-12;n<=12;n++)for(let f=0;f<4;f++){
      const a=E(n,f),c=H.coset(a);
      components.add(key(c));
      assert.equal(H.has(a),seen.has(key(a)));
      assert.equal(H.has(a),eq(c,one));
      if(H.has(a)){
        const {k,i,j}=H.coords(a);
        assert.deepEqual(H.at(k,i,j),a);
      }
      for(const b of gens)assert.deepEqual(H.coset(mul(a,b)),c);
    }
    if(H.d)assert.equal(components.size,H.indexIn(groups[1]));
  }
});
test('Chapter 3 conjugation and changes of reading order',()=>{
  const {conjugation,conjugationChoices}=require('../algebra.js');
  assert.deepEqual(conjugation(t,h),[[t,h,E(-1)],[E(-2,1)]]);
  assert.deepEqual(conjugation(t,h,true),[[E(-1),h,t],[E(2,1)]]);
  assert.deepEqual(conjugation(t,r)[1],[E(-2,3)]);
  assert.deepEqual(conjugation(h,g)[1],[inv(g)]);
  assert.deepEqual(conjugation(g,E(1,1))[1],[E(-1,1)]);
  assert.deepEqual(product([t,h,t]),h);
  for(const A of groups.slice(1)){
    const {targets,by}=conjugationChoices(A);
    assert(targets.length&&by.length);
    for(const rtl of [false,true])for(const x of by)for(const y of targets){
      const [moves,[z]]=conjugation(x,y,rtl);
      assert(moves.every(A.has)&&A.has(z));
      assert(eq(product(moves),z));
      assert(eq(mul(moves[0],y),mul(z,moves[0])));
      assert.equal(z.f,y.f);
      if(y.f&1){
        assert.equal(Math.abs(z.n%2),Math.abs(y.n%2));
        const index=x.f&1?2*x.n-y.n:y.n+(rtl?2:-2)*x.n;
        assert.equal(z.n,index);
      }else assert(z.n===sx(x)*y.n);
      if(!A.X||eq(y,v))assert(eq(z,y));
    }
  }
});
test('two involutions give a line with alternating edges, including shifted pairs',()=>{
  const {alternatingLine}=require('../algebra.js');
  for(const gens of [[h,E(1,1)],[E(2,1),h],[E(-3,3),E(4,3)],[E(1,3),h],[E(-5,3),E(2,1)]]){
    const H=subgroup(gens),line=alternatingLine(H);
    assert(eq(line.at(0),one));
    for(let k=-20;k<=20;k++){
      const a=line.at(k);
      assert(H.has(a));
      assert.equal(line.coordinate(a),k);
      assert(eq(mul(a,k%2?line.second:line.first),line.at(k+1)));
      assert(eq(mul(a,k%2?line.first:line.second),line.at(k-1)));
    }
  }
  assert.equal(alternatingLine(subgroup([h,v])),null);
  assert.equal(alternatingLine(subgroup([h,r])),null);
  assert.equal(alternatingLine(subgroup([h,t])),null);
});

test('all four sides of a conjugation diagram follow the selected generator edges',()=>{
  const {conjugation,conjugationChoices,conjugationPaths}=require('../algebra.js');
  for(const [i,A] of groups.entries()){
    if(!i)continue;
    const {targets,by}=conjugationChoices(A);
    const graphs=[A];
    if(i===1)graphs.push(subgroup([t,r,h]),subgroup([t,r,v]));
    if(i===3)graphs.push(subgroup([h,E(1,1)]));
    if(i===7)graphs.push(subgroup([E(2),E(3)]));
    for(const H of graphs)for(const rtl of [false,true])for(const x of by)for(const y of targets){
      const legs=conjugationPaths(conjugation(x,y,rtl),H);
      assert.equal(legs.length,4);
      assert(eq(legs[0].from,one)&&eq(legs[3].from,one));
      assert(eq(legs[0].to,legs[1].from)&&eq(legs[1].to,legs[2].from));
      assert(eq(legs[2].to,legs[3].to));
      for(const {steps,points,from,to,move} of legs){
        assert(steps&&eq(product(steps),move));
        assert(eq(points[0],from)&&eq(points.at(-1),to));
        for(const [j,s] of steps.entries()){
          assert(H.gens.some(a=>eq(a,s)||eq(inv(a),s)));
          assert(eq(mul(points[j],s),points[j+1]));
        }
      }
    }
  }
  assert.deepEqual(conjugationPaths(conjugation(t,h),groups[1])[3].steps,[h,inv(t),inv(t)]);
  assert.deepEqual(conjugationPaths(conjugation(t,h),subgroup([t,v])).map(p=>!!p.steps),[true,false,true,false]);
});
