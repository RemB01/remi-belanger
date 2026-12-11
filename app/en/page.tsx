import type {Metadata, Viewport} from 'next';
import Experience from '../vitrine/experience';
import VitrineStyles from '../vitrine/styles';

export const metadata:Metadata={
  title:'Rémi Bélanger — Handyman in Montréal',
  description:'Roofing and waterproofing, painting, drywall taping and small jobs in Montréal and the surrounding areas.',
  robots:{index:false,follow:false},
};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover'};

export default function EnglishHome() {
  return <><VitrineStyles/><Experience locale="en"/></>;
}
