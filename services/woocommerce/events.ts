import { urls } from '@/services/config';
import { requestJson } from '@/services/http';
import type { StoreProduct, TAAIEvent } from '@/types/event';
import { decodeHtml, stripHtml } from '@/utils/html';

const EVENT_CATEGORY_ID = 112;
const EVENTS_PAGE = `${urls.wordpress}/events/`;

type EventsPage = { content: { rendered: string } };

// The Events page contains poster figures followed by their registration captions.
export function eventsFromPage(html: string): TAAIEvent[] {
  const images: Array<{ url: string; link?: string }> = [];
  const events: TAAIEvent[] = [];
  const blocks = /<figure\b[^>]*>[\s\S]*?<\/figure>|<p\b[^>]*>[\s\S]*?<\/p>/gi;
  for (const block of html.match(blocks) ?? []) {
    if (/^<figure/i.test(block)) {
      const image = block.match(/<img\b[^>]*\bsrc=["']([^"']+)/i)?.[1];
      const link = block.match(/<a\b[^>]*\bhref=["']([^"']+)/i)?.[1];
      if (image) images.push({ url: decodeHtml(image), link: link && decodeHtml(link) });
      continue;
    }
    const name = decodeHtml(stripHtml(block));
    if (!name || !images.length) continue;
    const image = images.shift()!;
    const link = block.match(/<a\b[^>]*\bhref=["']([^"']+)/i)?.[1];
    const ticketUrl = decodeHtml(link ?? image.link ?? EVENTS_PAGE);
    events.push({
      id: events.length + 1,
      name,
      slug: `website-event-${events.length + 1}`,
      description: '',
      shortDescription: '',
      image: image.url,
      thumbnail: image.url,
      ticketUrl: ticketUrl.startsWith('https://') ? ticketUrl : EVENTS_PAGE,
      isInStock: false,
      memberTypes: [],
    });
  }
  return events;
}

export function mapEvent(p: StoreProduct): TAAIEvent {
  const ext = (p.extensions?.taai_event ?? {}) as Partial<
    Pick<TAAIEvent, 'date' | 'time' | 'venue' | 'organiser' | 'organiserEmail'>
  >;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: stripHtml(p.description),
    shortDescription: stripHtml(p.short_description),
    image: p.images?.[0]?.src,
    thumbnail: p.images?.[0]?.thumbnail ?? p.images?.[0]?.src,
    ticketUrl: p.permalink,
    isInStock: p.is_in_stock,
    memberTypes:
      p.attributes?.flatMap((a) =>
        a.name.toLowerCase().includes('member') ? a.terms.map((t) => t.name) : [],
      ) ?? [],
    ...ext,
  };
}
export async function getEvents(signal?: AbortSignal) {
  try {
    const pages = await requestJson<EventsPage[]>(
      `${urls.api}/wp/v2/pages?slug=events&_=${Date.now()}`,
      {},
      signal,
    );
    const currentEvents = eventsFromPage(pages[0]?.content?.rendered ?? '');
    if (currentEvents.length) return currentEvents;
  } catch (error) {
    if (signal?.aborted) throw error;
    // Older sites can still expose event products without an Events page.
  }
  const storeUrl = `${urls.store}/products?category=${EVENT_CATEGORY_ID}&per_page=100&orderby=date&order=desc`;
  let products: StoreProduct[];

  try {
    products = await requestJson<StoreProduct[]>(storeUrl, {}, signal);
    if (!products.length) {
      products = await requestJson<StoreProduct[]>(`${urls.mobile}/events`, {}, signal);
    }
  } catch (storeError) {
    try {
      products = await requestJson<StoreProduct[]>(`${urls.mobile}/events`, {}, signal);
    } catch {
      throw storeError;
    }
  }

  return products.map(mapEvent);
}
export async function getEvent(id: string, signal?: AbortSignal) {
  const eventId = encodeURIComponent(id);

  try {
    return mapEvent(
      await requestJson<StoreProduct>(`${urls.store}/products/${eventId}`, {}, signal),
    );
  } catch (storeError) {
    try {
      return mapEvent(
        await requestJson<StoreProduct>(`${urls.mobile}/events/${eventId}`, {}, signal),
      );
    } catch {
      throw storeError;
    }
  }
}
