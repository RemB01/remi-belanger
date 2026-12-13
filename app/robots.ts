import type {MetadataRoute} from 'next';
import {sitemapUrl} from './vitrine/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent:'*',
      disallow:['/api/', '/connexion', '/gestion', '/en/gestion', '/revision', '/en/revision'],
    },
    sitemap:sitemapUrl,
  };
}
