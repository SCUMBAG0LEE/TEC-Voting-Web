import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const templatePath = path.resolve(import.meta.dir, '../wrangler.toml');
const outputPath = path.resolve(import.meta.dir, '../wrangler.deploy.toml');

const hyperdriveId = process.env.HYPERDRIVE_ID?.trim();
const kvNamespaceId = process.env.KV_NAMESPACE_ID?.trim();
const r2BucketName = process.env.R2_BUCKET_NAME?.trim();

const missingVars: string[] = [];
if (!hyperdriveId) missingVars.push('HYPERDRIVE_ID');
if (!kvNamespaceId) missingVars.push('KV_NAMESPACE_ID');

if (missingVars.length > 0) {
  console.error(
    `Missing required build variable(s): ${missingVars.join(', ')}.\n` +
      'Set them under Workers & Pages -> tec-voting-backend -> Settings -> Builds -> Build variables.'
  );
  process.exit(1);
}

let rendered = fs.readFileSync(templatePath, 'utf8');

const requiredPlaceholders = ['YOUR_HYPERDRIVE_ID_HERE', 'YOUR_KV_NAMESPACE_ID_HERE'];
const missingPlaceholders = requiredPlaceholders.filter((token) => !rendered.includes(token));
if (missingPlaceholders.length > 0) {
  console.error(
    `Expected placeholder(s) not found in wrangler.toml: ${missingPlaceholders.join(', ')}.`
  );
  process.exit(1);
}

rendered = rendered.replace('YOUR_HYPERDRIVE_ID_HERE', () => hyperdriveId!);
rendered = rendered.replace('YOUR_KV_NAMESPACE_ID_HERE', () => kvNamespaceId!);

if (r2BucketName) {
  rendered = rendered.replace('bucket_name = "tec-storage"', () => `bucket_name = "${r2BucketName}"`);
}

const remainingPlaceholder = rendered.match(/YOUR_[A-Z0-9_]+_HERE/);
if (remainingPlaceholder) {
  console.error(`Unreplaced placeholder found in generated config: ${remainingPlaceholder[0]}.`);
  process.exit(1);
}

fs.writeFileSync(outputPath, rendered, 'utf8');
console.log('Generated wrangler.deploy.toml with Cloudflare resource bindings.');
