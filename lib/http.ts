export async function readLimited(request:Request,max:number){
 if(Number(request.headers.get('content-length')||0)>max)throw new Error('Contenu trop volumineux.');
 const reader=request.body?.getReader();if(!reader)return new Uint8Array();
 const chunks:Uint8Array[]=[];let length=0;
 while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>max){await reader.cancel();throw new Error('Contenu trop volumineux.');}chunks.push(value);}
 const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return bytes;
}
export async function readText(request:Request,max:number){return new TextDecoder().decode(await readLimited(request,max));}
