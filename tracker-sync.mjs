// Three-way merge. Nonoverlapping changes are combined; conflicting fields require a decision.
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export function sameValue(a,b){
  if(a===b)return true;
  if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>sameValue(v,b[i]));
  if(object(a)&&object(b)){const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&sameValue(a[k],b[k]));}
  return false;
}
const safeKey=k=>!['__proto__','constructor','prototype'].includes(k);
const idList=x=>Array.isArray(x)&&x.every(v=>object(v)&&typeof v.id==='string');
export function mergeTrackerStates(base,local,remote,choice){
  const conflicts=[];
  function merge(b,l,r,path){
    if(sameValue(l,r))return l;
    if(sameValue(l,b))return r;
    if(sameValue(r,b))return l;
    if(object(l)&&object(r)&&(object(b)||b===undefined)){
      const out={};for(const k of new Set([...Object.keys(b??{}),...Object.keys(r),...Object.keys(l)])){
        if(!safeKey(k))continue;
        const v=merge(b?.[k],l[k],r[k],path.concat(k));if(v!==undefined)out[k]=v;
      }return out;
    }
    if(idList(l)&&idList(r)&&(idList(b)||b===undefined)){
      const bm=new Map((b??[]).map(x=>[x.id,x])),lm=new Map(l.map(x=>[x.id,x])),rm=new Map(r.map(x=>[x.id,x]));
      return [...new Set([...rm.keys(),...lm.keys(),...bm.keys()])].flatMap(id=>{const v=merge(bm.get(id),lm.get(id),rm.get(id),path.concat(id));return v===undefined?[]:[v];});
    }
    conflicts.push(path.join(' / '));
    return choice==='remote'?r:l;
  }
  return {state:merge(base,local,remote,[]),conflicts};
}
