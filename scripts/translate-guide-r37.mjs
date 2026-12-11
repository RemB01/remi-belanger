import fs from 'node:fs';import ts from 'typescript';
const D=JSON.parse(fs.readFileSync('sources/i18n-en-r37.json','utf8'));
const canonical=new Set(['Rénovation','Aménagement','Entretien','À préciser','Maison','Condo','Logement locatif','Local commercial']);
function tr(value){if(Object.hasOwn(D,value))return D[value];const key=value.trim();if(Object.hasOwn(D,key))return value.slice(0,value.length-value.trimStart().length)+D[key]+value.slice(value.trimEnd().length);return value;}
function html(value){return value.replace(/>([^<]+)</g,(all,text)=>'>'+tr(text)+'<').replace(/(aria-label|title|placeholder|alt)="([^"]*)"/g,(all,key,v)=>key+'="'+tr(v)+'"');}
function translate(input,output){
 const source=fs.readFileSync(input,'utf8'),ast=ts.createSourceFile(input,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS),edits=[];
 function visit(n){
  if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)){
   let value=n.text,next=ts.isNoSubstitutionTemplateLiteral(n)?html(value):canonical.has(value)?value:tr(value);
   if(next!==value)edits.push([n.getStart(ast),n.getEnd(),JSON.stringify(next)]);
  }
  ts.forEachChild(n,visit);
 }
 visit(ast);let result=source;for(const[a,b,value]of edits.sort((x,y)=>y[0]-x[0]))result=result.slice(0,a)+value+result.slice(b);
 if(input.includes('guide-r37')){
  result=result.replace('./guide-model-r31.mjs','./guide-model-en-r37.mjs').replaceAll('/media/remi-welcome-r35/','/media/remi-voice-en-r37/').replaceAll('/media/remi-voice-r34/','/media/remi-voice-en-r37/');
  result=result.replace('button.textContent=value','button.textContent=displayValue(value)').replace("'Project type: '+draft.universe","'Project type: '+displayValue(draft.universe)").replace('"Project type: "+draft.universe','"Project type: "+displayValue(draft.universe)');
  result=result.replace("(draft.sector||'À préciser')","(draft.sector||'To be confirmed')").replace("(draft.name||'À préciser')","(draft.name||'To be confirmed')");
  const labels=Object.fromEntries([...canonical].map(k=>[k,D[k]||k]));
  result='const displayValue=value=>('+JSON.stringify(labels)+')[value]||value;\n'+result;
 }else{
  result=result.replace("headers:{'Content-Type':'application/json'}","headers:{'Content-Type':'application/json','X-Site-Language':'en'}").replace('key:submissionKey,name:','key:submissionKey,locale:\'en\',name:');
 }
 result='document.documentElement.lang="en-CA";\n'+result;
 if(!input.includes('guide-r37'))result='(()=>{\n'+result+'\n})();\n';
 fs.writeFileSync(output,result);
 console.log(output,edits.length+' translated literals/templates');
}
translate('public/guide-r37.js','public/guide-en-r37.js');translate('public/site.js','public/site-en-r37.js');

fs.writeFileSync('public/site-fr-r37.js','(()=>{document.documentElement.lang="fr-CA";\n'+fs.readFileSync('public/site.js','utf8')+'\n})();\n');
