import cards from '../../.generated/share-cards.json' with { type: 'json' };

interface ShareCard { path: string; alt: string }
export function shareCardFor(path: string): ShareCard | undefined {
  return (cards as Record<string, ShareCard>)[path];
}

// Metadata is read from source HTML by crawlers, without executing browser JS.
export function shareDescription(value: string) {
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length <= 200 ? text : text.slice(0, 197).replace(/\s+\S*$/, '') + '…';
}
