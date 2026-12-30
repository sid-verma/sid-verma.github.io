import cards from '../../.generated/share-cards.json' with { type: 'json' };

interface ShareCard { path: string; alt: string; version: string }
export function shareCardFor(path: string): ShareCard | undefined {
  return (cards as Record<string, ShareCard>)[path];
}

// LinkedIn can retain a low-resolution derivative against the article URL even
// after re-scraping a new image. Version only its share URL; citations, metadata
// and copied reader links continue to identify the clean canonical article.
export function linkedInShareUrlFor(canonical: string) {
  const url = new URL(canonical);
  const card = shareCardFor(url.pathname);
  if (card) url.searchParams.set('share', card.version);
  return url.href;
}

// Metadata is read from source HTML by crawlers, without executing browser JS.
export function shareDescription(value: string) {
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length <= 200 ? text : text.slice(0, 197).replace(/\s+\S*$/, '') + '…';
}
