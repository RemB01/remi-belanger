export const appointmentStates=['À préparer','À confirmer','Confirmé','Annulé'];
export type Planning={appointment_date:string;appointment_time:string;appointment_duration:number;appointment_status:string;site_address:string;sms_phone:string;sms_draft:string};
export function validatePlanning(raw:Partial<Planning>):Planning{
 const text=(v:unknown,max:number)=>typeof v==='string'&&v.length<=max?v.trim():'';
 const date=text(raw.appointment_date,10),time=text(raw.appointment_time,5),status=raw.appointment_status??'À préparer',address=text(raw.site_address,500),phone=text(raw.sms_phone,40),draft=text(raw.sms_draft,1600),duration=raw.appointment_duration??60;
 if(!appointmentStates.includes(status))throw new Error('État du rendez-vous invalide.');
 if((date&&!/^\d{4}-\d{2}-\d{2}$/.test(date))||(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))||Boolean(date)!==Boolean(time))throw new Error('Renseignez une date et une heure valides.');
 if(date){const d=new Date(date+'T12:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==date)throw new Error('Date du rendez-vous invalide.');}
 if(!Number.isInteger(duration)||duration<15||duration>480)throw new Error('La durée doit être comprise entre 15 et 480 minutes.');
 if(status==='Confirmé'&&(!date||!address))throw new Error('Ajoutez la date, l’heure et l’adresse avant de confirmer.');
 if((raw.site_address?.length??0)>500||(raw.sms_draft?.length??0)>1600||(raw.sms_phone?.length??0)>40)throw new Error('Adresse, numéro ou SMS trop long.');
 if(phone&&!/^\+?[\d\s().-]{6,40}$/.test(phone))throw new Error('Vérifiez le numéro destinataire du SMS.');
 return {appointment_date:date,appointment_time:time,appointment_duration:duration,appointment_status:status,site_address:address,sms_phone:phone,sms_draft:draft};
}
export function gpsLink(address:string){return address.trim()?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address.trim()):'';}
export function appointmentLabel(date:string,time:string,locale:'fr'|'en'='fr'){if(!date)return locale==='en'?'Date to confirm':'Date à préciser';return (locale==='en'?date:date.split('-').reverse().join('/'))+(locale==='en'?' at ':' à ')+time;}
export function prepareSMS(p:Planning,locale:'fr'|'en'='fr'){if(locale==='en'){const when=p.appointment_date?appointmentLabel(p.appointment_date,p.appointment_time,'en'):'date and time to confirm';return 'Rémi Bélanger · '+(p.appointment_status==='Annulé'?'Appointment cancelled':p.appointment_status==='Confirmé'?'Appointment confirmed':'Proposed appointment')+': '+when+'.'+(p.site_address?'\nAddress: '+p.site_address+'\nGPS: '+gpsLink(p.site_address):'\nProject address to confirm.')+(p.appointment_status==='À confirmer'||p.appointment_status==='À préparer'?'\nPlease confirm the details with Rémi.':'');}const when=p.appointment_date?appointmentLabel(p.appointment_date,p.appointment_time):'date et heure à préciser';return 'Rémi Bélanger · '+(p.appointment_status==='Annulé'?'Rendez-vous annulé':p.appointment_status==='Confirmé'?'Rendez-vous confirmé':'Proposition de rendez-vous')+' : '+when+'.'+(p.site_address?'\nAdresse : '+p.site_address+'\nGPS : '+gpsLink(p.site_address):'\nAdresse du chantier à préciser.')+(p.appointment_status==='À confirmer'||p.appointment_status==='À préparer'?'\nMerci de confirmer les détails avec Rémi.':'');}

// Local approximation, never a travel-time service. Postal FSA or explicit district.
export function sectorKey(address:string,sector=''){
 const postal=address.toUpperCase().match(/\b([ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z])[ -]?\d[ABCEGHJ-NPRSTV-Z]\d\b/);
 if(postal)return 'postal:'+postal[1];
 const value=sector.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 return value?'quartier:'+value:'';
}
export type AgendaEntry={id:string;date:string;time:string;duration:number;address:string;sector:string;name?:string};
export type SuggestedSlot={date:string;time:string;sameSector:boolean;sector:string;neighbor?:string};
const minutes=(time:string)=>Number(time.slice(0,2))*60+Number(time.slice(3,5));
const hhmm=(v:number)=>String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0');
export function suggestSlots(address:string,sector:string,entries:AgendaEntry[],duration=60,today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),nowTime='00:00'):SuggestedSlot[]{
 const key=sectorKey(address,sector),all=entries.filter(e=>e.date>=today&&/^\d{2}:\d{2}$/.test(e.time));
 const matching=key?all.filter(e=>sectorKey(e.address,e.sector)===key):[];
 const dates=[...new Set(matching.map(e=>e.date))].sort();
 const result:SuggestedSlot[]=[];
 const addDay=(date:string,sameSector:boolean)=>{
  const day=all.filter(e=>e.date===date),neighbors=matching.filter(e=>e.date===date);
  const starts=Array.from({length:19},(_,i)=>480+i*30).filter(start=>start+duration<=1020&&(date!==today||start>minutes(nowTime))&&!day.some(e=>start<minutes(e.time)+e.duration+20&&start+duration+20>minutes(e.time)));
  // Nearest available slot to an existing visit, leaving 20 minutes for transitions.
  if(sameSector)starts.sort((a,b)=>Math.min(...neighbors.map(e=>Math.abs(a-(minutes(e.time)+e.duration))))-Math.min(...neighbors.map(e=>Math.abs(b-(minutes(e.time)+e.duration)))));
  for(const start of starts.slice(0,2))result.push({date,time:hhmm(start),sameSector,sector:key,neighbor:neighbors[0]?.name});
 };
 for(const date of dates.slice(0,7))addDay(date,true);
 if(result.length<4){for(let n=1;n<=14&&result.length<6;n++){const d=new Date(today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);const date=d.toISOString().slice(0,10);if(![0,6].includes(d.getUTCDay())&&!dates.includes(date))addDay(date,false);}}
 return result.slice(0,6);
}
