import {useEffect, useId, useState} from 'react';

const imageUrl='/v70/logo-rb.jpg';
const viewBox='49 191 770 732';

// Clip the approved image to the five moving pieces while keeping its original pixels.
const pieces = [
  {
    name: 'r',
    bounds: [132, 365, 349, 547],
    outline: 'M134 541L357 383C371 373 383 366 397 366C415 366 425 382 425 405L425 551C425 607 393 655 340 687L477 909H377L266 724L232 751V908L214 909H134V656L216 598L233 615V674L298 626C329 602 350 569 350 531V477L136 628L133 625Z',
  },
  {
    name: 'b',
    bounds: [441, 364, 302, 548],
    outline: 'M444 396C445 379 457 366 475 366C486 366 497 371 507 379L658 492C699 520 720 555 720 597C720 630 701 660 668 675C718 698 739 733 739 779C739 851 680 909 608 909H510L460 830Q462 826 479 827H587C624 827 646 809 646 777C646 743 619 727 589 727H527L445 668L445 649Q446 644 455 644H585C614 644 634 624 634 593C634 568 618 550 595 534L445 429Z',
  },
  {
    name: 'insert-haut',
    bounds: [442, 453, 86, 185],
    outline: 'M448 456L520 506Q524 509 524 514V619L520 631Q519 636 514 636H446L444 632L446 461Z',
  },
  {
    name: 'insert-bas',
    bounds: [442, 680, 86, 138],
    outline: 'M448 683L521 738Q524 740 524 745V804L519 815H446L444 811L446 687Z',
  },
  {
    name: 'toit',
    bounds: [56, 198, 757, 293],
    outline: 'M59 458L401 212C420 198 443 197 463 212L578 296V273L592 237Q593 233 597 233H666Q670 233 670 237V361L808 458Q811 460 808 464L785 488H682Q678 488 671 484L434 315L192 487Q189 489 181 489H83Z',
  },
] as const;

type Placement = {x:number;y:number;width:number;height:number};

function LogoPiece({piece}:{piece:typeof pieces[number]}) {
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const [x,y,width,height]=piece.bounds;
  return (
    <svg x={x} y={y} width={width} height={height} viewBox={`${x} ${y} ${width} ${height}`}>
      <defs><clipPath id={id}><path d={piece.outline}/></clipPath></defs>
      <image href={imageUrl} width="864" height="1152" clipPath={`url(#${id})`}/>
    </svg>
  );
}

function AssemblingLogo({header=false}:{header?:boolean}) {
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const asset=new Image();
    asset.onload=()=>setReady(true);
    asset.src=imageUrl;
    return ()=>{asset.onload=null;};
  },[]);

  return (
    <div className={header?'v65-brand-mark v75-logo-motion v75-header-motion':'v62-monogram v75-logo-motion'} data-ready={ready} aria-hidden="true">
      <div className="v75-logo-rig">
        {pieces.map(piece=>{
          const [x,y,width,height]=piece.bounds;
          const origin=`${(x+width/2-49)/770*100}% ${(y+height/2-191)/732*100}%`;
          return (
            <div className="v75-logo-piece" key={piece.name} data-piece={piece.name}
              style={{transformOrigin:origin}}>
              <svg viewBox={viewBox} focusable="false"><LogoPiece piece={piece}/></svg>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Monogram({animated=false,header=false,placement}:{animated?:boolean;header?:boolean;placement?:Placement}) {
  if(animated) return <AssemblingLogo header={header}/>;
  return (
    <svg {...placement} className={placement?undefined:'v65-brand-mark'} viewBox={viewBox} aria-hidden="true" focusable="false">
      {pieces.map(piece=><LogoPiece key={piece.name} piece={piece}/>)}
    </svg>
  );
}
