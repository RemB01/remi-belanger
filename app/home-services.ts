import {serviceProfiles,slogan} from '../public/rb-services.mjs';

type Language = 'fr' | 'en';
const escape = (value:string) => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');

export function homeServices(locale:Language){
 const en=locale==='en';
 return {
  slogan:slogan[locale],
  navigation:serviceProfiles.map(p=>`<a href="#service-${p.slug}" data-universe="${escape(p.value)}">${escape(en?p.label:p.value)}</a>`).join(''),
  cards:serviceProfiles.map(p=>`<article class="step" id="service-${p.slug}"><h3>${escape(en?p.label:p.value)}</h3><p>${escape(p[locale])}</p></article>`).join(''),
  options:serviceProfiles.map(p=>`<option value="${escape(p.value)}">${escape(en?p.label:p.value)}</option>`).join(''),
 };
}
