/** Downscale on the phone: smaller free-tier storage footprint and no EXIF metadata. */
export async function compressPhoto(file:File):Promise<Blob>{
 if(!/^image\/(jpeg|png|webp)$/.test(file.type))throw new Error('Photo JPEG, PNG ou WebP requise (convertir HEIC).');
 if(file.size>20*1024*1024)throw new Error('Photo source limitée à 20 Mo.');
 const image=await createImageBitmap(file);
 try{const ratio=Math.min(1,1400/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Redimensionnement indisponible.');ctx.fillStyle='#F4F1EC';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  for(const quality of [.85,.7,.5,.35]){const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,'image/jpeg',quality));if(blob&&blob.size<=1000000)return blob;}
  throw new Error('Photo trop grande après compression. Choisissez une image plus petite.');
 }finally{image.close();}
}
