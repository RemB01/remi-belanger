import {useId} from 'react';
import {Monogram} from './monogram';

export function Avatar({label}:{label:string}) {
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const portrait='/v62/remi.webp';
  return (
    <svg className="v65-avatar-image" viewBox="-12 4 784 766" role="img" aria-label={label} focusable="false">
      <svg x="0" y="0" width="760" height="1042" viewBox="0 0 760 1042">
        <defs>
          <radialGradient id={`${id}-feather`}>
            <stop offset=".47" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/>
          </radialGradient>
          <mask id={`${id}-lips`} x="321" y="245" width="114" height="72" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse">
            <ellipse cx="377" cy="278" rx="54" ry="29" fill={`url(#${id}-feather)`}/>
          </mask>
          <linearGradient id={`${id}-patch`} x2=".8" y2="1">
            <stop stopColor="#263043"/><stop offset="1" stopColor="#141c2b"/>
          </linearGradient>
        </defs>
        <image href={portrait} width="760" height="1042"/>
        <image className="v75-mouth-rest" href="/v75/remi-levres.webp" x="321" y="245" width="114" height="72" mask={`url(#${id}-lips)`}/>
        <image className="v79-mouth-rounded" href="/v79/remi-levres-arrondies.webp" x="321" y="245" width="114" height="72" mask={`url(#${id}-lips)`}/>
        <g transform="rotate(-2 228 642)" aria-hidden="true">
          <rect x="193" y="607" width="71" height="73" rx="8" fill={`url(#${id}-patch)`} stroke="#344359" strokeWidth="1.6"/>
          <rect x="196" y="610" width="65" height="67" rx="6" stroke="#6c8199" strokeOpacity=".32" strokeDasharray="2 2" fill="none"/>
          <Monogram placement={{x:198,y:614,width:61,height:58}}/>
        </g>
      </svg>
    </svg>
  );
}
