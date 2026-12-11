import {useId} from 'react';

export function RoofPlan({stage,label}:{stage:number;label:string}) {
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const paint=(name:string)=>`url(#${id}-${name})`;
  const layer=(index:number)=>({
    className:'v73-roof-layer',
    'data-layer':index,
    'data-visible':stage>=index,
    'data-current':stage===index,
  });
  return (
    <svg className="v73-roof-plan" viewBox="0 0 704 418" role="img" aria-label={label} fill="none">
      <defs>
        <linearGradient id={`${id}-support`} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#314d67" stopOpacity=".35"/><stop offset="1" stopColor="#13283d" stopOpacity=".78"/>
        </linearGradient>
        <linearGradient id={`${id}-membrane`} x1="0" x2="1" y1=".2" y2=".9">
          <stop stopColor="#53718b" stopOpacity=".76"/><stop offset="1" stopColor="#233c54" stopOpacity=".95"/>
        </linearGradient>
        <pattern id={`${id}-points`} width="6" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".56" fill="#b7cce2" opacity=".62"/>
        </pattern>
      </defs>

      <g className="v73-roof-guides">
        <path d="M43 278 352 413 663 278M42 129 352 265 662 129M82 332 522 117M158 359 591 149M239 392 668 184M43 184 473 394M120 154 553 363M212 117 622 332"/>
        <path d="M352 54v341M85 210v136m534-136v136M112 339v30m240 16v21m241-67v30"/>
      </g>

      <g {...layer(0)}>
        <path className="v73-roof-frame" fill={paint('support')} d="m113 246 239 114 239-114v46L352 403 113 289Z"/>
        <path className="v73-roof-frame" fill={paint('support')} d="m113 246 239-115 239 115-239 114Z"/>
        <path fill={paint('points')} opacity=".45" d="m113 246 239-115 239 115-239 114Z"/>
        <path className="v73-roof-frame" d="m113 257 239 114 239-114m-478 12 239 114 239-114M352 360v43m-49-20v-46m-54 20v-46m-55 20v-46m-51 22v-47m260 119v-47m55 22v-48m54 21v-47m51 23v-47"/>
        <path className="v73-roof-detail" d="m159 268 236-116m-179 143 236-116m-179 143 236-116m-179 143 236-116M160 225l239 112m-193-135 239 113m-193-135 239 113m-194-135 241 114"/>
        <g className="v73-roof-callout">
          <path d="M165 271 99 305H55m225 39-66 48H145"/>
          <circle cx="165" cy="271" r="4"/><circle cx="280" cy="344" r="4"/>
        </g>
      </g>

      <g {...layer(1)}>
        <path className="v73-roof-frame" fill="#29465c" fillOpacity=".64" d="m119 225 233-111 233 111-233 111Z"/>
        <path className="v73-roof-detail" d="m119 225 233-111 233 111-233 111Zm25 0 208-99 208 99-208 99Zm70-32 233 112m-139-155 233 111m-37-15 24-11m-25 11-48-22m-9 0 9-5 9 5-9 5Zm-108-65 78 36m-25-8 17 8-7-15"/>
        <path className="v73-roof-accent" d="m119 225 233 111 233-111m-233 111v12m-233-123v12m466-12v12"/>
        <g className="v73-roof-callout">
          <path d="M143 235 91 190H43m412 34 80-72h97"/>
          <circle cx="143" cy="235" r="4"/><circle cx="455" cy="224" r="4"/>
        </g>
      </g>

      <g {...layer(2)}>
        <path className="v73-roof-frame" fill={paint('membrane')} d="m118 190 234-111 234 111-234 113Z"/>
        <path fill={paint('points')} d="m118 190 234-111 234 111-234 113Z" opacity=".8"/>
        <path className="v73-roof-frame" d="m118 190 234 113 234-113m0 7L352 310l-234-113m234 106v7m-234-120v7m468-7v7"/>
        <path className="v73-roof-accent" d="m185 158 234 113m-156-150 234 112m-156-149 234 112"/>
        <path className="v73-roof-detail" d="m191 155 234 113m-157-150 234 113m-155-150 233 112m-442-7 219 105 218-105"/>
        <g className="v73-roof-callout">
          <path d="M231 180 153 97H55m398 115 84-112h95m-231 180 105 71h108"/>
          <circle cx="231" cy="180" r="4"/><circle cx="453" cy="212" r="4"/><circle cx="401" cy="280" r="4"/>
        </g>
      </g>

      <g {...layer(3)}>
        <path className="v73-roof-accent" d="m118 190 234-111 234 111-234 113-234-113m389 5 9-4 9 4-9 5Z"/>
        <g className="v73-roof-callout">
          <path d="M145 202 83 145H43m474 50 59-71h69M352 303l81 66h182"/>
          <circle cx="145" cy="202" r="4"/><circle cx="517" cy="195" r="4"/><circle cx="352" cy="303" r="4"/>
        </g>
        <path className="v73-roof-detail" d="m176 177 7 7 13-14m299 7 7 7 13-14M346 282l7 7 13-14"/>
      </g>
    </svg>
  );
}
