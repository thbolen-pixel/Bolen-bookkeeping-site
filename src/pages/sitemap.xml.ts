import b from '../data/business.json';
// Canonical, indexable pages only. /thank-you/ and the 404 page stay out.
const paths = ['/', '/attorneys/', '/services/', '/services/bookkeeping/', '/services/catch-up-bookkeeping/', '/services/payroll/', '/about/', '/contact-us/', '/privacy/'];
export const GET = () =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${b.url}${p}</loc></url>`).join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
