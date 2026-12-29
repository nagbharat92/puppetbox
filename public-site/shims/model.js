// The public sample uses text and absolute times. Alignment requires the local service.
export const tokens=text=>text.trim().split(/\s+/).filter(Boolean);
export function script(text){
 let h=2166136261;
 for(const c of tokens(text).join(' ')){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}
 return {id:'script-'+(h>>>0).toString(16).padStart(8,'0'),text};
}
export function alignWords(){throw Error('Alignment requires the local workspace.');}
