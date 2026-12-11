export type QuoteLine = { id: string; kind: 'material'|'labour'|'other'; description: string; unit: string; quantityMilli: number|null; unitPriceCents: number|null; availableMilli: number|null };
export type QuoteWorkbook = {
  version: 1; requestId: string; clientName: string; address: string; phone: string; visitDate: string;
  visitNotes: string; scope: string; measurements: string; exclusions: string; constraints: string;
  terms: string; timing: string; businessDetails: string;
  taxMode: 'unconfirmed'|'none'|'rates'; taxConfirmed: boolean; gstMilliPercent: number|null; qstMilliPercent: number|null;
  lines: QuoteLine[];
};
export function emptyWorkbook(): QuoteWorkbook {
  return {version:1,requestId:'',clientName:'',address:'',phone:'',visitDate:'',visitNotes:'',scope:'',measurements:'',exclusions:'',constraints:'',terms:'',timing:'',businessDetails:'',taxMode:'unconfirmed',taxConfirmed:false,gstMilliPercent:null,qstMilliPercent:null,lines:[]};
}
/** Convert human decimals without binary floating-point rounding of money. */
export function scaledInput(value:string,places:number):number|null {
  const s=value.trim().replace(',','.'); if(!s)return null;
  if(!new RegExp('^\\d+(?:\\.\\d{0,'+places+'})?$').test(s))throw new Error('Nombre invalide.');
  const [whole,fraction='']=s.split('.');const n=Number(whole)*10**places+Number(fraction.padEnd(places,'0'));
  if(!Number.isSafeInteger(n))throw new Error('Nombre trop grand.'); return n;
}
export function decimalInput(value:number|null,places:number):string {return value===null?'':(value/10**places).toFixed(places).replace(/\.?0+$/,'')||'0';}
export function validateWorkbook(raw:unknown):QuoteWorkbook {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Fiche de soumission invalide.');
  const v=raw as Record<string,unknown>, q=emptyWorkbook(); if(v.version!==1)throw new Error('Version de fiche invalide.');
  const limits={requestId:100,clientName:120,address:300,phone:40,visitDate:10,visitNotes:10000,scope:5000,measurements:2000,exclusions:2000,constraints:2000,terms:2000,timing:500,businessDetails:1000};
  for(const [key,max] of Object.entries(limits)){if(typeof v[key]!=='string'||(v[key] as string).length>max)throw new Error('Vérifie les champs de la fiche.');(q as any)[key]=(v[key] as string).trim();}
  if(q.visitDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(q.visitDate)||!Number.isFinite(Date.parse(q.visitDate+'T12:00:00Z'))||new Date(q.visitDate+'T12:00:00Z').toISOString().slice(0,10)!==q.visitDate))throw new Error('Date de visite invalide.');
  if(!['unconfirmed','none','rates'].includes(String(v.taxMode))||typeof v.taxConfirmed!=='boolean')throw new Error('Choix de taxes invalide.');
  q.taxMode=v.taxMode as QuoteWorkbook['taxMode'];q.taxConfirmed=v.taxConfirmed;
  for(const key of ['gstMilliPercent','qstMilliPercent'] as const){const n=v[key];if(n!==null&&(!Number.isSafeInteger(n)||(n as number)<0||(n as number)>100000))throw new Error('Taux de taxes invalide.');q[key]=n as number|null;}
  if(!Array.isArray(v.lines)||v.lines.length>60)throw new Error('Maximum de 60 postes par soumission.');
  const ids=new Set<string>();q.lines=v.lines.map((x:any)=>{
    if(!x||typeof x.id!=='string'||x.id.length>80||!x.id||ids.has(x.id)||!['material','labour','other'].includes(x.kind)||typeof x.description!=='string'||x.description.length>300||typeof x.unit!=='string'||x.unit.length>30)throw new Error('Poste de soumission invalide.');ids.add(x.id);
    for(const [key,max] of [['quantityMilli',100000000],['unitPriceCents',10000000],['availableMilli',100000000]] as const){if(x[key]!==null&&(!Number.isSafeInteger(x[key])||x[key]<0||x[key]>max))throw new Error('Quantité ou prix invalide.');}
    return {id:x.id,kind:x.kind,description:x.description.trim(),unit:x.unit.trim(),quantityMilli:x.quantityMilli,unitPriceCents:x.unitPriceCents,availableMilli:x.availableMilli};
  });
  const total=q.lines.reduce((sum,line)=>sum+(line.quantityMilli!==null&&line.unitPriceCents!==null?Math.round(line.quantityMilli*line.unitPriceCents/1000):0),0);
  if(!Number.isSafeInteger(total)||total>10000000000)throw new Error('Montant de soumission invalide.');return q;
}
export function quoteTotals(q:QuoteWorkbook){
  const complete=q.lines.length>0&&q.lines.every(l=>l.description&&l.unit&&l.quantityMilli!==null&&l.quantityMilli>0&&l.unitPriceCents!==null);
  const knownSubtotal=q.lines.reduce((s,l)=>s+(l.quantityMilli!==null&&l.unitPriceCents!==null?Math.round(l.quantityMilli*l.unitPriceCents/1000):0),0);
  const subtotal=complete?knownSubtotal:null;
  const taxKnown=q.taxConfirmed&&(q.taxMode==='none'||(q.taxMode==='rates'&&q.gstMilliPercent!==null&&q.qstMilliPercent!==null));
  const gst=subtotal===null||!taxKnown?null:q.taxMode==='none'?0:Math.round(subtotal*q.gstMilliPercent!/100000);
  const qst=subtotal===null||!taxKnown?null:q.taxMode==='none'?0:Math.round(subtotal*q.qstMilliPercent!/100000);
  return {knownSubtotal,subtotal,gst,qst,total:subtotal===null||gst===null||qst===null?null:subtotal+gst+qst};
}
export function quoteMissing(q:QuoteWorkbook,locale='fr'):string[]{
  const en=locale==='en', missing:string[]=[];
  for(const [k,fr,english] of [['clientName','Nom du client','Client name'],['address','Adresse du chantier','Project address'],['scope','Travaux proposés','Proposed work'],['exclusions','Inclusions et exclusions à préciser','Inclusions and exclusions'],['terms','Conditions de paiement et validité','Payment terms and validity'],['timing','Période des travaux','Work timing'],['businessDetails','Identité et mentions professionnelles applicables','Business identity and applicable professional details']] as const)if(!q[k])missing.push(en?english:fr);
  if(!q.lines.length)missing.push(en?'At least one priced item':'Au moins un poste chiffré');
  q.lines.forEach((l,i)=>{if(!l.description||!l.unit||l.quantityMilli===null||l.quantityMilli<=0||l.unitPriceCents===null)missing.push((en?'Item ':'Poste ')+(i+1)+(en?': description, unit, quantity and price':': description, unité, quantité et prix'));});
  if(quoteTotals(q).total===null)missing.push(en?'Applicable taxes to verify':'Taxes applicables à vérifier');return missing;
}
export function money(cents:number|null,locale='fr'){return cents===null?(locale==='en'?'To confirm':'À confirmer'):new Intl.NumberFormat(locale==='en'?'en-CA':'fr-CA',{style:'currency',currency:'CAD'}).format(cents/100);}
export function materialNeeds(q:QuoteWorkbook){return q.lines.filter(l=>l.kind==='material').map(l=>({...l,toBuyMilli:l.quantityMilli===null||l.availableMilli===null?null:Math.max(0,l.quantityMilli-l.availableMilli)}));}
export function renderQuote(q:QuoteWorkbook,locale='fr'){
  const en=locale==='en',totals=quoteTotals(q),required=(s:string)=>s||(en?'[To confirm]':'[À confirmer]');
  const rows=q.lines.map(l=>`${l.description||required('')} · ${l.quantityMilli===null?required(''):decimalInput(l.quantityMilli,3)} ${l.unit||required('')} × ${money(l.unitPriceCents,locale)} = ${money(l.quantityMilli===null||l.unitPriceCents===null?null:Math.round(l.quantityMilli*l.unitPriceCents/1000),locale)}`);
  return [en?'PROJECT QUOTE — RÉMI BÉLANGER':'SOUMISSION DE TRAVAUX — RÉMI BÉLANGER','',`${en?'Client':'Client'} : ${required(q.clientName)}`,`${en?'Project address':'Adresse du chantier'} : ${required(q.address)}`,'',en?'PROPOSED WORK':'TRAVAUX PROPOSÉS',required(q.scope),q.measurements?`\n${en?'Measurements to verify':'Mesures à vérifier'} : ${q.measurements}`:'',q.constraints?`\n${en?'Project constraints':'Contraintes du projet'} : ${q.constraints}`:'','',en?'EXCLUSIONS / SCOPE DETAILS':'EXCLUSIONS / PRÉCISIONS',required(q.exclusions),'',en?'ITEMS':'POSTES',...(rows.length?rows:[required('')]),'',`${en?'Subtotal before tax':'Sous-total avant taxes'} : ${money(totals.subtotal,locale)}`,q.taxMode==='none'&&q.taxConfirmed?(en?'Taxes not collected — confirmed by the administrator.':'Taxes non perçues — choix confirmé par l’administrateur.'):`TPS / GST : ${money(totals.gst,locale)}\nTVQ / QST : ${money(totals.qst,locale)}`,`${en?'Total':'Total'} : ${money(totals.total,locale)}`,'',en?'TIMING — TO CONFIRM WITH THE CLIENT':'PÉRIODE — À CONFIRMER AVEC LE CLIENT',required(q.timing),'',en?'PAYMENT TERMS AND VALIDITY':'PAIEMENTS ET VALIDITÉ',required(q.terms),'',en?'BUSINESS DETAILS':'IDENTITÉ PROFESSIONNELLE',required(q.businessDetails),'',en?'Internal approval and client acceptance are separate steps.':'L’approbation interne et l’accord du client sont deux étapes distinctes.','Rémi Bélanger','info.remibelanger@gmail.com'].filter((x,i,a)=>x!==''||a[i-1]!=='').join('\n');
}
export function printableQuote(body:string,subject:string,status:string,locale='fr'){
  const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  return `<!doctype html><html lang="${locale==='en'?'en-CA':'fr-CA'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(subject)}</title><style>body{font:16px/1.65 Arial,sans-serif;color:#082b57;max-width:780px;margin:32px auto;padding:0 20px}header{border-bottom:3px solid #ef6c30;padding-bottom:16px}h1{font-size:24px}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}.actions button{font:inherit;padding:10px 16px}@media print{body{margin:0;max-width:none}.actions{display:none}pre{font-size:11pt}@page{margin:18mm}}</style><header><h1>Rémi Bélanger</h1><p>${escape(subject)}</p><p>${escape(status)}</p></header><main><pre>${escape(body)}</pre></main><p class="actions"><button onclick="window.print()">${locale==='en'?'Print / save as PDF':'Imprimer / enregistrer en PDF'}</button></p></html>`;
}
