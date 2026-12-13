import type {MetadataRoute} from 'next';
import {vitrineUrls} from './vitrine/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.values(vitrineUrls).map(url=>({url}));
}
