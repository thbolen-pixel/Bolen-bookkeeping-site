// Makes the derived images from the two supplied brand files. Run `npm run images`
// after replacing src/assets/teresa-bolen.jpg or src/assets/logo.png.
// Nothing here ever enlarges a source image.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const photo = at('src/assets/teresa-bolen.jpg');
const logo = at('src/assets/logo.png');

// Crops are stored as fractions of the supplied 936x1448 framing. If a
// replacement photo is framed differently, adjust these and look at the result.
const { width: W, height: H } = await sharp(photo).metadata();
const crop = (x, y, w, h) => ({
  left: Math.round((x / 936) * W),
  top: Math.round((y / 1448) * H),
  width: Math.floor((w / 936) * W),
  height: Math.floor((h / 1448) * H),
});
const jpeg = { quality: 92, chromaSubsampling: '4:4:4' };
await Promise.all([
  sharp(photo).extract(crop(0, 250, 936, 936)).jpeg(jpeg).toFile(at('src/assets/teresa-square.jpg')),
  sharp(photo).extract(crop(68, 190, 800, 1000)).jpeg(jpeg).toFile(at('src/assets/teresa-portrait.jpg')),
]);

const mark = await sharp(logo).metadata();
if (mark.width < 250) console.warn(`logo.png is ${mark.width}px. Google asks for 250px or more, so ask for the original.`);
// Schema logo: supplied size, capped at 512.
await sharp(logo).resize({ width: 512, withoutEnlargement: true }).png().toFile(at('public/images/logo.png'));
// Header mark: trims the white margin so the ring meets the edge of its circle.
const ring = Math.round(mark.width * 0.78);
const margin = Math.round((mark.width - ring) / 2);
await sharp(logo).extract({ left: margin, top: margin, width: ring, height: ring }).png().toFile(at('src/assets/logo-mark.png'));
// Icons: the centre of the mark, because the ring text cannot be read this small.
const inner = Math.round(mark.width * 0.56);
const edge = Math.round((mark.width - inner) / 2);
const centre = await sharp(logo).extract({ left: edge, top: Math.round(edge * 0.94), width: inner, height: inner }).png().toBuffer();
for (const size of [32, 48]) await sharp(centre).resize(size, size).png().toFile(at(`public/favicon-${size}.png`));
const small = await sharp(logo).resize({ width: 150, withoutEnlargement: true }).png().toBuffer();
await sharp({ create: { width: 180, height: 180, channels: 3, background: '#fff' } })
  .composite([{ input: small, gravity: 'centre' }]).png().toFile(at('public/apple-touch-icon.png'));
console.log('Images written.');
