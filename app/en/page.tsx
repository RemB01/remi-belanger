import type {Metadata, Viewport} from 'next';
import Experience from '../vitrine/experience';
import VitrineStyles from '../vitrine/styles';
import {vitrineLanguages, vitrineUrls} from '../vitrine/seo';

export const metadata:Metadata={
  title:'Rémi Bélanger — Handyman in Montréal',
  description:'Roofing and waterproofing, painting, drywall taping and small jobs in Montréal and the surrounding areas.',
  robots:{index:true,follow:true},
  alternates:{canonical:vitrineUrls['en-CA'],languages:vitrineLanguages},
};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover'};

export default function EnglishHome() {
  return <><VitrineStyles/><Experience locale="en"/></>;
}
