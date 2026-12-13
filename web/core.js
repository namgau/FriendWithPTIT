export function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function imageUrl(value){
  if(typeof value!=='string'||!value)return '';
  try{const url=new URL(value,'https://app.thangtechno.id.vn');if(url.protocol!=='https:')return '';if(value.startsWith('/')&&!value.startsWith('//'))return url.pathname+url.search;return url.href;}catch{return '';}
}
export const DISCOVER_PHOTO = Object.freeze({blurLevel:0.45,revealed:false});
export const PROFILE_PHOTO = Object.freeze({blurLevel:0.86,revealed:false});
// Match metadata is server-authoritative. Never unlock from a similarity score
// or from the currently paginated client message history.
export function matchPhotoState(match){
  const revealed=match?.revealEligible===true && !match?.anonymous && !match?.other?.anonymous;
  const raw=Number(match?.effectiveMessageCount);
  const effective=Number.isFinite(raw)?Math.max(0,Math.min(30,raw)):0;
  return {revealed,blurLevel:revealed?0:Math.round((0.95-0.8*effective/30)*10000)/10000};
}
export function profilePhotoState(profile,matches,fallback=PROFILE_PHOTO){
  const match=matches.find(item=>!item.anonymous&&!item.other?.anonymous&&
    ((profile?.userId&&item.other?.userId===profile.userId)||(profile?.id&&item.other?.id===profile.id)));
  return match?matchPhotoState(match):fallback;
}
// Pages are already ordered by the server, including microsecond/UUID ties.
export function prependPage(older,current){const seen=new Set();return [...older,...current].filter(item=>{if(seen.has(item.id))return false;seen.add(item.id);return true;});}
export function mergeLatest(current,latest){
  if(!current.length)return {items:latest,disjoint:true};
  if(!latest.length)return {items:[],disjoint:true};
  const ids=new Set(current.map(item=>item.id));
  if(!latest.some(item=>ids.has(item.id)))return {items:latest,disjoint:true};
  const first=current.findIndex(item=>item.id===latest[0].id);
  // Everything before the latest window is already loaded history.
  if(first>=0)return {items:prependPage(current.slice(0,first),latest),disjoint:false};
  // Latest reaches further back than the loaded page; the server's order wins.
  return {items:latest,disjoint:false};
}
