// Inline, bounded raster images use the existing group storage on every host.
export const groupPhotoMaxLength=350_000;
export function validateGroupPhoto(value){
 const invalid=()=>{throw Object.assign(new Error('Guruh rasmi yaroqsiz. JPG, PNG yoki WebP rasm tanlang.'),{status:400})};
 if(value==='')return '';
 if(typeof value!=='string')return invalid();
 if(value.length>groupPhotoMaxLength)throw Object.assign(new Error('Guruh rasmi juda katta. Kichikroq rasm tanlang.'),{status:413});
 const match=value.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
 if(!match||match[2].length%4!==0)return invalid();
 let bytes;try{bytes=Uint8Array.from(atob(match[2]),char=>char.charCodeAt(0))}catch{return invalid()}
 if(bytes.length<24)return invalid();
 const starts=(signature,offset=0)=>signature.every((byte,index)=>bytes[offset+index]===byte);
 const valid=match[1]==='jpeg'?starts([255,216,255])&&bytes.at(-2)===255&&bytes.at(-1)===217
  :match[1]==='png'?starts([137,80,78,71,13,10,26,10])&&starts([73,72,68,82],12)
  :starts([82,73,70,70])&&starts([87,69,66,80],8);
 if(!valid)return invalid();
 return value;
}
