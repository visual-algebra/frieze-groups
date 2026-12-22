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
