const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const parts=ms=>Object.fromEntries(formatter.formatToParts(new Date(ms)).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
export function torontoInstant(date,time){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new Error('Ajoute une date et une heure valides.');
 const base=Date.parse(date+'T'+time+':00Z');if(!Number.isFinite(base)||new Date(base).toISOString().slice(0,16)!==date+'T'+time)throw new Error('Date invalide.');
 const offsets=new Set([-36,0,36].map(h=>{const trial=base+h*3600000,p=parts(trial);return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`)-trial;}));
 const candidates=[...offsets].map(o=>base-o).filter(ms=>{const p=parts(ms);return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`===date+'T'+time;});
 if(candidates.length!==1)throw new Error('Cette heure est inexistante ou ambiguë au changement d’heure du Québec. Choisis une autre heure avant l’export.');
 return candidates[0];
}
const stamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
const escapeICS=value=>String(value??'').replaceAll('\\','\\\\').replace(/\r\n|\r|\n/g,'\\n').replaceAll(';','\\;').replaceAll(',','\\,');
export function foldICS(line){let result='',bytes=0;for(const char of line){const n=new TextEncoder().encode(char).length;if(bytes+n>75){result+='\r\n ';bytes=1;}result+=char;bytes+=n;}return result;}
export function calendarFile(p,name='Client',id='appointment',now=Date.now(),locale='fr'){
 if(p.appointment_status==='Annulé')throw new Error('Ce rendez-vous est annulé. Modifie ou retire aussi toute copie déjà importée dans ton agenda.');
 if(!Number.isInteger(p.appointment_duration)||p.appointment_duration<15||p.appointment_duration>480)throw new Error('Durée invalide.');
 const start=torontoInstant(p.appointment_date,p.appointment_time),status=p.appointment_status==='Confirmé'?'CONFIRMED':'TENTATIVE';
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RB//Agenda//'+(locale==='en'?'EN':'FR'),'CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+String(id).replace(/[^a-zA-Z0-9-]/g,'')+'@remibelanger.local','DTSTAMP:'+stamp(now),'DTSTART:'+stamp(start),'DTEND:'+stamp(start+p.appointment_duration*60000),'SUMMARY:'+escapeICS('Rémi Bélanger · '+name),'LOCATION:'+escapeICS(p.site_address),'DESCRIPTION:'+escapeICS((locale==='en'?({'Confirmé':'Confirmed','À préparer':'To prepare','À confirmer':'To confirm'}[p.appointment_status]||p.appointment_status)+'\nQuebec time. Exported copy: later changes must be updated manually in this calendar.':p.appointment_status+'\nHeure du Québec. Copie exportée : toute modification devra être reportée manuellement dans cet agenda.')),'STATUS:'+status,'END:VEVENT','END:VCALENDAR'];
 return lines.map(foldICS).join('\r\n')+'\r\n';
}
export function requestsCSV(items,locale='fr'){const columns=[['Référence','id'],['Reçu le','created_at'],['Nom','name'],['Courriel','email'],['Téléphone','phone'],['Univers','universe'],['Secteur','sector'],['Projet','description'],['État','status'],['Date du rendez-vous','appointment_date'],['Heure Québec','appointment_time'],['Adresse','site_address'],['Notes','notes']];const labels={Référence:'Reference','Reçu le':'Received',Nom:'Name',Courriel:'Email',Téléphone:'Phone',Univers:'Work type',Secteur:'Area',Projet:'Project',État:'Status','Date du rendez-vous':'Appointment date','Heure Québec':'Quebec time',Adresse:'Address',Notes:'Notes'};if(locale==='en')columns.forEach(x=>x[0]=labels[x[0]]||x[0]);const cell=v=>{let s=String(v??'');if(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};return '\uFEFF'+[columns.map(x=>cell(x[0])).join(';'),...items.map(row=>columns.map(x=>cell(row[x[1]])).join(';'))].join('\r\n');}
export function downloadText(text,filename,mime){const url=URL.createObjectURL(new Blob([text],{type:mime})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function smsRecipientURL(phone){const clean=String(phone||'').replace(/[\s().-]/g,'');return /^\+?\d{6,15}$/.test(clean)?'sms:'+clean:'';}
