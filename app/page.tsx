import type {Metadata, Viewport} from 'next';
import Experience from './vitrine/experience';
import VitrineStyles from './vitrine/styles';
import {vitrineLanguages, vitrineUrls} from './vitrine/seo';

export const metadata:Metadata={
  robots:{index:true,follow:true},
  alternates:{canonical:vitrineUrls['fr-CA'],languages:vitrineLanguages},
};

export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover'};

export default function Home() {
  return <><VitrineStyles/><Experience locale="fr"/></>;
}
