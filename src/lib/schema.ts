import b from '../data/business.json';

const id = (path: string) => `${b.url}${path}`;
export const areaServed = [
  ...b.areaServed.cities.map((name) => ({ '@type': 'City', name })),
  ...b.areaServed.counties.map((name) => ({ '@type': 'AdministrativeArea', name })),
];

export const homeSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'AccountingService',
      '@id': id('/#business'),
      name: b.name,
      url: id('/'),
      telephone: b.phone.schema,
      email: b.email,
      image: id('/images/og-default.jpg'),
      logo: id('/images/logo.png'),
      description: b.description,
      foundingDate: b.founded,
      address: {
        '@type': 'PostalAddress',
        addressLocality: b.location.locality,
        addressRegion: b.location.region,
        addressCountry: b.location.country,
      },
      areaServed,
      openingHoursSpecification: [
        { '@type': 'OpeningHoursSpecification', dayOfWeek: b.hours.days, opens: b.hours.opens, closes: b.hours.closes },
      ],
      founder: { '@id': id('/about/#teresa') },
      sameAs: [b.google.profileUrl],
    },
    {
      '@type': 'Person',
      '@id': id('/about/#teresa'),
      name: b.owner,
      jobTitle: 'Bookkeeper',
      url: id('/about/'),
      worksFor: { '@id': id('/#business') },
    },
    {
      '@type': 'WebSite',
      '@id': id('/#website'),
      url: id('/'),
      name: b.name,
      publisher: { '@id': id('/#business') },
    },
  ],
};

export const serviceSchema = (path: string, name: string, serviceType: string, audience?: string) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  '@id': id(`${path}#service`),
  name,
  serviceType,
  url: id(path),
  areaServed,
  provider: { '@id': id('/#business') },
  ...(audience && { audience: { '@type': 'Audience', audienceType: audience } }),
});

export interface Crumb { name: string; path: string }
export const breadcrumbSchema = (crumbs: Crumb[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: id(c.path) })),
});
