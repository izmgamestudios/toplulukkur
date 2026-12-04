// src/lib/media.ts
// Mirrors public.https_url_valid / public.video_url_valid so forms fail fast with a clear message.

export const HTTPS_URL = /^https:\/\/[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(:[0-9]{2,5})?(\/\S*)?$/i;
export const VIDEO_URL =
  /^https:\/\/((www\.|m\.)?youtube\.com\/(watch\?v=|shorts\/)[A-Za-z0-9_-]{6,}|youtu\.be\/[A-Za-z0-9_-]{6,}|(www\.)?vimeo\.com\/[0-9]{3,})([?&#]\S*)?$/i;

export function isHttpsUrl(value: string) {
  return value.length <= 2048 && HTTPS_URL.test(value);
}

/**
 * Converts an accepted YouTube/Vimeo URL into a privacy-friendly embed URL.
 * Returns null for anything else so the UI never iframes arbitrary hosts.
 */
export function toEmbedUrl(url: string): string | null {
  if (!VIDEO_URL.test(url)) return null;
  const parsed = new URL(url);
  const host = parsed.hostname.replace(/^(www\.|m\.)/, '');
  let id: string | null = null;
  if (host === 'youtu.be') id = parsed.pathname.slice(1);
  else if (host === 'youtube.com') id = parsed.pathname.startsWith('/shorts/') ? parsed.pathname.split('/')[2] : parsed.searchParams.get('v');
  if (id && /^[A-Za-z0-9_-]{6,}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
  if (host === 'vimeo.com') {
    const vid = parsed.pathname.split('/')[1];
    if (/^[0-9]{3,}$/.test(vid)) return `https://player.vimeo.com/video/${vid}?dnt=1`;
  }
  return null;
}
