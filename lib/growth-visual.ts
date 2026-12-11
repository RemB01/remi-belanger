import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import sharp from 'sharp';
import {database} from '../db';
import {socialTemplate} from './social-template';

export async function brandedPNG(title:string,subtitle:string,locale:'fr'|'en'='fr'){
 const logo=(await readFile(join(process.cwd(),'public','rb-growth.png'))).toString('base64');
 let svg=socialTemplate(title,subtitle)
  .replace('xmlns="http://www.w3.org/2000/svg"','xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"')
  .replace(/<text x="70" y="120"[^>]*>RB<\/text>/,`<image x="67" y="35" width="108" height="103" xlink:href="data:image/png;base64,${logo}"/>`);
 if(locale==='en')svg=svg.replace('PETITS TRAVAUX','SMALL JOBS').replace('ET ENTRETIEN','AND MAINTENANCE')
  .replace('Illustration graphique RB · Ne représente pas un chantier réel','RB graphic illustration');
 return sharp(Buffer.from(svg)).png({compressionLevel:9}).toBuffer();
}

export async function growthImage(id:string){
 const asset=await database.prepare(`SELECT m.mime,c.data_base64 FROM media_files m
  JOIN media_contents c ON c.media_id=m.id WHERE m.id=?`).bind(id).first<{mime:string;data_base64:string}>();
 if(!asset)throw new Error('Visuel introuvable.');
 return {mime:asset.mime,bytes:Buffer.from(asset.data_base64,'base64')};
}

export async function comparePhotos(before:string,after:string){
 const images=await Promise.all([before,after].map(async id=>sharp((await growthImage(id)).bytes)
  .rotate().resize(470,670,{fit:'cover'}).png().toBuffer()));
 const frame=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080"><rect width="1080" height="1080" fill="#F4F1EC"/><path d="M0 0h1080v180H0z" fill="#082B57"/><path d="M0 174h1080v6H0z" fill="#FF5A0A"/><g font-family="sans-serif" font-weight="bold"><text x="55" y="110" fill="#fff" font-size="53">Rémi Bélanger</text><text x="55" y="984" fill="#082B57" font-size="34">AVANT</text><text x="555" y="984" fill="#082B57" font-size="34">APRÈS</text></g></svg>');
 return sharp(frame).composite([{input:images[0],left:55,top:228},{input:images[1],left:555,top:228}]).png({palette:true,quality:90}).toBuffer();
}
