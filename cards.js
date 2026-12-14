export const colors=['r','y','b','g']
export const names={r:'红',b:'蓝',y:'黄',g:'绿',x:'',reverse:'反转',skip:'跳过',two:'+2',wild:'变色',four:'+4',swap:'换手',note:'手写'}
export const title=c=>names[c.color]+(names[c.kind]??c.kind)+(c.slot?c.slot:'')
export const types=['0','1','2','3','4','5','6','7','8','9','skip','two','reverse']
export const black=['wild','four','swap','note']
export const defaultSet={numbers:2,zero:2,actions:1,wild:2,four:2,hand:7,target:0,extended:false,notes:[]}
export function count(set){
  return 4*(set.numbers*9+set.zero+set.actions*3)+set.wild+set.four+(set.extended?1+set.notes.length:0)
}
export function matches(c,top,color){
  return c.color==='x'||c.color===color||c.kind===top.kind
}
export function effect(c,set){
  return c.kind==='note'?set.notes[c.slot-1].effect:c.kind
}
export const noteEffects=['reverse','two','skip','wild']
export const effects={reverse:'反转方向',skip:'跳过下家',two:'下家摸两张并跳过',wild:'指定颜色',four:'下家接受或质疑',swap:'双方同意后交换手牌'}
export function label(c,set){
  if(c.kind!=='note')return title(c)
  const note=set.notes[c.slot-1]
  return note.label+' · '+effects[note.effect]
}
