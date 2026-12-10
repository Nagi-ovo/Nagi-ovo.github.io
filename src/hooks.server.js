// Prerendered pages get the right <html lang> in the HTML itself (the app.html default is "en").
export function handle({ event, resolve }) {
  if (!event.url.pathname.startsWith('/x-scholar/zh')) return resolve(event);
  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace('<html lang="en"', '<html lang="zh-CN"'),
  });
}
