const sketches = [
  'm16 70 40-36 54 15 42-13 47 36-42 14-53-13-45 15Z M16 70v18l43 15 45-15 53 13 42-16V72 M56 34l48 39v15m6-39 47 37v15m-10-67 17 11 17-5-17-10Zm-7 30 18 5 17-5-17-6Z',
  'm18 59 81-26 95 24-78 30Z M18 59v36l98 27 78-30V57m-78 30v35m-69-57v36m88-29v41 M99 33v38m-32-9 35 9 38-13m-14 33 32-13v28m-132-33 50 14v22m75-53 22 5-23 9-24-6Z',
  'm15 73 93-35 86 28-91 37Z M15 73v13l88 30 91-37V66m-91 37v13M41 64l89 28m-67-37 90 29m-69-37 88 29M45 83v19m33-7v15m62-9v13m33-26v12m-51-72 48 15v21m-48-36v19m49 4 17-6v22',
  'm20 63 68-28 107 31-70 29Z M20 63v20l105 31 70-30V66m-70 29v19m-62-62 106 29m-90-35 105 28M39 73v15m43-4v17m79-19v13m-74-43 23-8 25 7-22 9Z M98 47V31l21-7 18 6v15m-18-21v17',
];

export function TechnicalDiagram({index}:{index:number}) {
  return <svg className="v62-technical" viewBox="0 0 210 146" fill="none" aria-hidden="true">
    <path d="M7 105 105 135l100-35M7 94 10 122l79 24M204 47v52M34 21 5 34v56" stroke="#8faabd" strokeWidth=".65" opacity=".36"/>
    <path d={sketches[index]} stroke="#bfd0df" strokeWidth="1" strokeLinejoin="round"/>
    <path d="M9 67v24m-4-24h8m-8 24h8m171-41 18 7v29m-5-31 8 4" stroke="#ff7734" strokeWidth=".85"/>
  </svg>;
}
