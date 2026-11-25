const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7_2) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
];

const BLOCKED_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\./,
  /^\[?::1\]?$/,
  /^\[?fc00:/i,
  /^\[?fe80:/i,
  /\.internal$/i,
  /\.local$/i,
];

export function normalizeUrl(rawInput: string): URL {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Empty URL or domain input');
  }
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withProtocol);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported protocol: ${parsed.protocol}`);
  }
  const host = parsed.hostname.toLowerCase();
  if (!host.includes('.') || BLOCKED_HOST_PATTERNS.some((re) => re.test(host))) {
    throw new Error(`Disallowed or invalid target hostname: ${host}`);
  }
  return parsed;
}

export interface SafeFetchResult {
  ok: boolean;
  status: number;
  finalUrl: string;
  contentType: string;
  body: string;
  latencyMs: number;
  error?: string;
}

export async function safeFetchText(
  targetUrl: string,
  options: { timeoutMs?: number; accept?: string; maxBytes?: number } = {}
): Promise<SafeFetchResult> {
  const timeoutMs = options.timeoutMs ?? 12_000;
  const maxBytes = options.maxBytes ?? 1_500_000;
  const start = Date.now();
  const parsed = normalizeUrl(targetUrl);
  const ua = USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': ua,
        Accept:
          options.accept ??
          'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    // Re-validate final redirected URL against SSRF blocklist
    if (res.url) {
      normalizeUrl(res.url);
    }

    const contentType = res.headers.get('content-type') ?? '';
    const reader = res.body?.getReader();
    let body = '';

    if (reader) {
      const decoder = new TextDecoder('utf-8', { fatal: false });
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        body += decoder.decode(value, { stream: true });
        if (received >= maxBytes) {
          await reader.cancel();
          break;
        }
      }
      body += decoder.decode();
    } else {
      body = (await res.text()).slice(0, maxBytes);
    }

    return {
      ok: res.ok,
      status: res.status,
      finalUrl: res.url || parsed.toString(),
      contentType,
      body,
      latencyMs: Date.now() - start,
    };
  } catch (err: unknown) {
    // Fallback from https -> http if TLS failed on initial bare domain
    if (parsed.protocol === 'https:' && !rawHasExplicitHttps(targetUrl)) {
      try {
        const httpUrl = new URL(parsed.toString());
        httpUrl.protocol = 'http:';
        const fallbackRes = await fetch(httpUrl.toString(), {
          method: 'GET',
          redirect: 'follow',
          headers: { 'User-Agent': ua },
          signal: AbortSignal.timeout(Math.min(timeoutMs, 8_000)),
        });
        if (fallbackRes.url) normalizeUrl(fallbackRes.url);
        const text = (await fallbackRes.text()).slice(0, maxBytes);
        return {
          ok: fallbackRes.ok,
          status: fallbackRes.status,
          finalUrl: fallbackRes.url || httpUrl.toString(),
          contentType: fallbackRes.headers.get('content-type') ?? '',
          body: text,
          latencyMs: Date.now() - start,
        };
      } catch {
        // Ignore fallback error and report original
      }
    }

    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status: 0,
      finalUrl: parsed.toString(),
      contentType: '',
      body: '',
      latencyMs: Date.now() - start,
      error: message,
    };
  } finally {
    clearTimeout(timer);
  }
}

function rawHasExplicitHttps(input: string): boolean {
  return /^https:\/\//i.test(input.trim());
}

export async function mapConcurrent<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function next(): Promise<void> {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const runners = Array.from({ length: Math.max(1, Math.min(concurrency, items.length)) }, () =>
    next()
  );
  await Promise.all(runners);
  return results;
}
