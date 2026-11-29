const upstreamOrigin = 'https://studyroom-capstone.onrender.com';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(request, response) {
  const rawPath = Array.isArray(request.query.path)
    ? request.query.path.join('/')
    : request.query.path;
  const path = rawPath?.replace(/^\/+/, '');

  if (
    !path
    || !/^(api|socket\.io)\/[A-Za-z0-9._~!$&'()*+,;=:@%/-]*$/.test(path)
    || path.includes('\\')
    || path.split('/').includes('..')
  ) {
    response.status(400).json({ success: false, message: 'Invalid proxy path' });
    return;
  }

  const url = new URL(`${upstreamOrigin}/${path}`);
  for (const [key, value] of Object.entries(request.query)) {
    if (key === 'path') continue;
    if (Array.isArray(value)) {
      value.forEach((item) => url.searchParams.append(key, item));
    } else if (value !== undefined) {
      url.searchParams.set(key, value);
    }
  }

  const headers = new Headers();
  for (const [key, value] of Object.entries(request.headers)) {
    const lowerKey = key.toLowerCase();
    if (
      ['host', 'origin', 'referer', 'content-length', 'connection', 'transfer-encoding', 'accept-encoding'].includes(lowerKey)
      || lowerKey.startsWith('x-vercel-')
    ) {
      continue;
    }
    if (Array.isArray(value)) {
      value.forEach((item) => headers.append(key, item));
    } else if (value !== undefined) {
      headers.set(key, value);
    }
  }
  headers.set('origin', upstreamOrigin);

  let body;
  if (!['GET', 'HEAD'].includes(request.method)) {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    body = Buffer.concat(chunks);
  }

  try {
    const upstream = await fetch(url, {
      method: request.method,
      headers,
      body,
      redirect: 'manual',
    });

    upstream.headers.forEach((value, key) => {
      const lowerKey = key.toLowerCase();
      if (!['content-encoding', 'transfer-encoding', 'connection', 'keep-alive', 'content-length', 'set-cookie'].includes(lowerKey)) {
        response.setHeader(key, value);
      }
    });
    const cookies = upstream.headers.getSetCookie?.() || [];
    cookies.forEach((cookie) => response.appendHeader('Set-Cookie', cookie));

    response.status(upstream.status);
    response.end(Buffer.from(await upstream.arrayBuffer()));
  } catch {
    response.status(502).json({ success: false, message: 'API upstream unavailable' });
  }
}
