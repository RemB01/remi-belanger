import type {Viewport} from 'next';
import Experience from './vitrine/experience';
import VitrineStyles from './vitrine/styles';

export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover'};

export default function Home() {
  return <><VitrineStyles/><Experience locale="fr"/></>;
}
