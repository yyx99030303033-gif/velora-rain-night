// Browser storage contains paint settings only; malformed data never alters the model.
export const DEFAULT_PAINT=Object.freeze({version:1,preset:'original',color:'#df8ec9',roughness:.25,clearcoat:1,iridescence:.18});
export const PAINT_PRESETS=Object.freeze([
 {id:'original',label:'原作粉紫',color:'#df8ec9'},
 {id:'pink',label:'珠光樱粉',color:'#e7a0c5'},
 {id:'lavender',label:'薰衣草紫',color:'#b4a0e6'},
 {id:'rose',label:'玫瑰香槟',color:'#d4a48f'},
 {id:'pearl',label:'珍珠白',color:'#e0e3e8'},
 {id:'graphite',label:'石墨黑',color:'#404852'},
]);
export function validatePaint(value){
 if(!value||value.version!==1||typeof value.color!=='string'||!/^#[a-f0-9]{6}$/i.test(value.color))return null;
 if(!['custom',...PAINT_PRESETS.map(p=>p.id)].includes(value.preset))return null;
 for(const [key,min,max]of [['roughness',.12,.55],['clearcoat',0,1],['iridescence',0,.5]])if(typeof value[key]!=='number'||!Number.isFinite(value[key])||value[key]<min||value[key]>max)return null;
 return {version:1,preset:value.preset,color:value.color.toLowerCase(),roughness:value.roughness,clearcoat:value.clearcoat,iridescence:value.iridescence};
}
export function createPaintSession(initial=DEFAULT_PAINT){
 let committed=validatePaint(initial)||{...DEFAULT_PAINT},draft={...committed};
 return {get committed(){return {...committed}},get draft(){return {...draft}},begin(){draft={...committed};return {...draft}},preview(value){const next=validatePaint(value);if(!next)throw Error('车漆参数不合法');draft=next;return {...draft}},commit(){committed={...draft};return {...committed}},cancel(){draft={...committed};return {...draft}}};
}
