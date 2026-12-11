const styles=['typographie.css','v62/site.css','v65/layout.css','v73/case-study.css'];

export default function VitrineStyles() {
  return styles.map(path=><link key={path} rel="stylesheet" href={'/'+path}/>);
}
