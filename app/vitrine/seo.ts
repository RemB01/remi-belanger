const origin = 'https://remi-belanger.onrender.com';

export const vitrineUrls = {
  'fr-CA': origin + '/',
  'en-CA': origin + '/en',
};

export const vitrineLanguages = {
  ...vitrineUrls,
  'x-default': vitrineUrls['fr-CA'],
};

export const sitemapUrl = origin + '/sitemap.xml';
