/** Canvas export stays on the device; no image API. */
export async function downloadVisual(id:string){
 const r=await fetch('/api/gestion/media/'+encodeURIComponent(id));if(!r.ok)throw new Error('Visuel indisponible.');const blob=await r.blob(),url=URL.createObjectURL(blob),image=new Image();
 try{await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error('Lecture du visuel impossible.'));image.src=url;});const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1080;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas indisponible');ctx.drawImage(image,0,0,1080,1080);const png=await new Promise<Blob|null>(r=>canvas.toBlob(r,'image/png'));if(!png)throw new Error('Export indisponible');const link=document.createElement('a'),out=URL.createObjectURL(png);link.href=out;link.download='RB-visuel.png';link.click();setTimeout(()=>URL.revokeObjectURL(out),1000);}finally{URL.revokeObjectURL(url);}
}
