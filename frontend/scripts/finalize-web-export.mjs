import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const indexPath = fileURLToPath(new URL('../dist/index.html', import.meta.url));
const metadata = [
  '<meta name="description" content="My PADI is a multilingual AI companion for conversation, learning, and everyday life." />',
  '<meta name="theme-color" content="#102e29" />',
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
  '<meta name="apple-mobile-web-app-title" content="My PADI" />',
  '<link rel="manifest" href="/manifest.json" />',
  '<link rel="icon" type="image/png" sizes="192x192" href="/icons/padi-192.png" />',
  '<link rel="apple-touch-icon" href="/icons/padi-180.png" />',
];

const html = await readFile(indexPath, 'utf8');
const existingMetadata = metadata.map((tag) => html.includes(tag));

if (existingMetadata.every(Boolean)) {
  console.log('PADI web install metadata is already present.');
} else {
  if (existingMetadata.some(Boolean)) {
    throw new Error('The exported PADI HTML contains incomplete web install metadata.');
  }

  const headEnd = html.indexOf('</head>');
  if (headEnd === -1) {
    throw new Error('The exported PADI HTML is missing its closing head tag.');
  }

  const insertion = `  ${metadata.join('\n  ')}\n`;
  await writeFile(indexPath, `${html.slice(0, headEnd)}${insertion}${html.slice(headEnd)}`);
  console.log('Added PADI web install metadata to the exported app.');
}
