// SVG(표준 입력) → WebP(표준 출력) — app/api/ai_images.py 가 부른다. 실행: node app/scripts/svg_to_webp.mjs <너비> <높이>
import { createRequire } from 'node:module';

const sharp = createRequire(new URL('../web/package.json', import.meta.url))('sharp');
const [width, height] = process.argv.slice(2).map(Number);
if (!(width > 0 && width <= 4096 && height > 0 && height <= 4096)) throw new Error('크기가 올바르지 않습니다.');
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const out = await sharp(Buffer.concat(chunks), { density: 144, limitInputPixels: 64_000_000 }).resize(width, height, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 92, alphaQuality: 100 }).toBuffer();
process.stdout.write(out);
