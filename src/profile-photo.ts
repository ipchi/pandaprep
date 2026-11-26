export const PROFILE_PHOTO_MAX_LENGTH=26000;

// Keep a real photo below the existing 40 KB profile API request limit.
export async function prepareProfilePhoto(file:File):Promise<string>{
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8_000_000)throw new Error('PNG, JPG yoki WEBP rasm tanlang (8 MB gacha).');
 const url=URL.createObjectURL(file);
 try{
  const image=await new Promise<HTMLImageElement>((resolve,reject)=>{const next=new Image();next.onload=()=>resolve(next);next.onerror=()=>reject(new Error('Rasmni ochib bo‘lmadi.'));next.src=url});
  const side=Math.min(image.naturalWidth,image.naturalHeight);if(!side)throw new Error('Rasm o‘lchami noto‘g‘ri.');
  const canvas=document.createElement('canvas');canvas.width=192;canvas.height=192;
  const context=canvas.getContext('2d');if(!context)throw new Error('Bu brauzerda rasmni tayyorlab bo‘lmadi.');
  context.fillStyle='#ffffff';context.fillRect(0,0,192,192);
  context.drawImage(image,(image.naturalWidth-side)/2,(image.naturalHeight-side)/2,side,side,0,0,192,192);
  for(const quality of [.86,.74,.62,.5,.38,.26]){const value=canvas.toDataURL('image/jpeg',quality);if(value.startsWith('data:image/jpeg;base64,')&&value.length<=PROFILE_PHOTO_MAX_LENGTH)return value}
  throw new Error('Rasmni kichraytirib qayta tanlang.');
 }finally{URL.revokeObjectURL(url)}
}
