import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

await writeFile(new URL('../data/build-version.json', import.meta.url), JSON.stringify({ version: randomUUID() }));
