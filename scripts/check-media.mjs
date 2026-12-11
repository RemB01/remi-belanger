import {readFile,readdir,access} from 'node:fs/promises';
const files=['app/home-content.ts','app/home-content-en.ts',...(await readdir('public')).filter(v=>/\.(css|js|mjs)$/.test(v)).map(v=>'public/'+v)];
for(const file of await readdir('app/vitrine')){
 if(/\.tsx?$/.test(file))files.push('app/vitrine/'+file);
}
files.push('public/v62/site.css','public/v65/layout.css','public/v73/case-study.css');
const urls=new Set();
for(const file of files){const s=await readFile(file,'utf8');for(const m of s.matchAll(/\/(?:media|v\d+)\/[\w/.-]+\.(?:mp3|mp4|webm|webp|png|jpe?g|woff2|svg|css)/g))urls.add(m[0]);}
for(const dir of await readdir('public/media',{withFileTypes:true})){if(!dir.isDirectory())continue;try{const m=JSON.parse(await readFile('public/media/'+dir.name+'/manifest.json','utf8'));for(const clip of Object.values(m.clips||{}))if(clip.url)urls.add(clip.url);}catch{}}
const narration=JSON.parse(await readFile('app/vitrine/narration-timing.json','utf8'));
for(const [locale,tracks] of Object.entries(narration)){
 for(const [clip,timing] of Object.entries(tracks)){
  urls.add(timing.src??`/v71/voix/${locale}-${clip}.mp3`);
 }
}
const missing=[];for(const url of [...urls].sort()){try{await access('public'+url);}catch{missing.push(url);}}
console.log(`${urls.size} médias référencés ; ${missing.length} absents.`);if(missing.length){console.log(missing.join('\n'));process.exitCode=1;}
