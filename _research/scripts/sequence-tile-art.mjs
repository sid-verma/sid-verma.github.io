import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';

// Sequence tile and essay banner art is described by the files themselves:
// assets/images/sequences/tiles/<topic>/<key>-<width>.webp  ->  { [topic]: { [key]: [smallest, largest width] } }
// Adding or replacing artwork therefore never edits a shared manifest.
export function sequenceTileArt(tilesDir) {
  const art = {};
  for (const topic of readdirSync(tilesDir).sort()) {
    const topicDir = path.join(tilesDir, topic);
    if (!statSync(topicDir).isDirectory()) continue;
    for (const file of readdirSync(topicDir).sort()) {
      const match = /^(.+)-(\d+)\.webp$/.exec(file);
      if (match) ((art[topic] ??= {})[match[1]] ??= []).push(Number(match[2]));
    }
  }
  for (const keys of Object.values(art)) {
    for (const [key, widths] of Object.entries(keys)) keys[key] = [Math.min(...widths), Math.max(...widths)];
  }
  return art;
}
