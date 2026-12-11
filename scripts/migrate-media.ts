import nextEnv from '@next/env';
import {readFile} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
nextEnv.loadEnvConfig(process.cwd());
const {database,getClient}=await import('../db');
const rows=(await database.prepare('SELECT id,filename FROM media_files WHERE id NOT IN (SELECT media_id FROM media_contents)').all()).results;
for(const row of rows){const name=String(row.filename);if(basename(name)!==name)throw new Error('Nom invalide');const bytes=await readFile(resolve(process.env.LEGACY_UPLOAD_DIR||'./data/uploads',name));if(bytes.length>1000000)throw new Error('Compresser cette ancienne photo à moins de 1 Mo avant migration : '+name);await database.prepare('INSERT INTO media_contents (media_id,data_base64) VALUES (?,?)').bind(row.id,bytes.toString('base64')).run();}
console.log(rows.length+' anciennes photos importées dans la base.');getClient().close();
