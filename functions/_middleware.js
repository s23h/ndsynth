// Middleware: inject OG meta tags for shared track links (?t=<id>)
const BOT_UA = /Twitterbot|facebookexternalhit|Slackbot|LinkedInBot|Discordbot|WhatsApp|TelegramBot|Googlebot|bingbot/i;

export async function onRequest({ request, next, env }) {
  const url = new URL(request.url);
  const trackId = url.searchParams.get('t');

  // Only intercept root path with ?t= param from bots
  if (!trackId || url.pathname !== '/') return next();

  const ua = request.headers.get('User-Agent') || '';
  if (!BOT_UA.test(ua)) return next();

  // Fetch track metadata
  let track;
  try {
    const { results } = await env.DB.prepare(
      'SELECT name, author FROM tracks WHERE id = ?'
    ).bind(trackId).all();
    if (!results.length) return next();
    track = results[0];
  } catch {
    return next();
  }

  const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const title = escape(track.name);
  const author = escape(track.author);
  const ogImage = `${url.origin}/api/tracks/${trackId}/og-image`;
  const pageUrl = `${url.origin}/?t=${trackId}`;

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Listen to ${title} by ${author} · stochastic.fm</title>
  <meta property="og:type" content="website"/>
  <meta property="og:title" content="Listen to ${title} by ${author}"/>
  <meta property="og:description" content="A beat on stochastic.fm — the non-deterministic drum machine"/>
  <meta property="og:image" content="${ogImage}"/>
  <meta property="og:image:width" content="600"/>
  <meta property="og:image:height" content="315"/>
  <meta property="og:url" content="${pageUrl}"/>
  <meta name="twitter:card" content="summary_large_image"/>
  <meta name="twitter:title" content="Listen to ${title} by ${author}"/>
  <meta name="twitter:description" content="A beat on stochastic.fm — the non-deterministic drum machine"/>
  <meta name="twitter:image" content="${ogImage}"/>
  <meta http-equiv="refresh" content="0;url=${pageUrl}"/>
</head>
<body></body>
</html>`;

  return new Response(html, {
    headers: { 'Content-Type': 'text/html;charset=utf-8' },
  });
}
