// en la parte de play, cambia yt-search por soundcloud
let url = query;
if (!query.includes('http')) {
  const results = await playdl.search(query, { source: { soundcloud: true } });
  url = results[0].url;
}
const stream = await playdl.stream(url);
