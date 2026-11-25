import * as cheerio from 'cheerio';
import { safeFetchText } from './http.js';

export interface PricingTier {
  name: string;
  monthlyPrice: number | null;
  annualMonthlyEquivalent: number | null;
  currency: string;
  billingModel: 'flat' | 'per_seat' | 'usage_based' | 'custom_enterprise' | 'free';
  hasFreeTrial: boolean;
  ctaText: string;
  features: string[];
}

export interface PricingPageSnapshot {
  url: string;
  domain: string;
  reachable: boolean;
  httpStatus: number;
  pageTitle: string;
  hasFreeTier: boolean;
  hasAnnualDiscount: boolean;
  maxAnnualDiscountPercent: number | null;
  hasEnterpriseCustomTier: boolean;
  hasUsageBasedPricing: boolean;
  currenciesDetected: string[];
  plans: PricingTier[];
  fingerprint: string;
  capturedAt: string;
  error?: string;
}

export interface PricingChangeEvent {
  type:
    | 'plan_added'
    | 'plan_removed'
    | 'monthly_price_changed'
    | 'annual_price_changed'
    | 'free_tier_changed'
    | 'enterprise_tier_changed'
    | 'features_changed';
  planName?: string;
  before?: string | number | boolean | null;
  after?: string | number | boolean | null;
  summary: string;
}

export interface PricingDiffReport {
  url: string;
  changed: boolean;
  changeCount: number;
  events: PricingChangeEvent[];
  current: PricingPageSnapshot;
}

const KNOWN_TIER_NAMES =
  /^(free|hobby|starter|basic|lite|personal|solo|indie|plus|standard|essential|essentials|core|pro|professional|team|teams|growth|scale|business|company|organization|premium|advanced|enterprise|custom|ultimate)$/i;

const CURRENCY_MAP: Record<string, string> = {
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
  'CA$': 'CAD',
  'A$': 'AUD',
};

export function extractPricingFromHtml(url: string, html: string, status = 200): PricingPageSnapshot {
  const parsedUrl = new URL(url);
  const domain = parsedUrl.hostname.replace(/^www\./i, '').toLowerCase();
  const $ = cheerio.load(html);

  $('script:not([type="application/ld+json"]), style, noscript, svg').remove();

  const pageTitle = $('title').first().text().replace(/\s+/g, ' ').trim();
  const fullText = $('body').text().replace(/\s+/g, ' ');

  const currenciesDetected = detectCurrencies(fullText);
  const primaryCurrency = currenciesDetected[0] ?? 'USD';

  const discountMatch = fullText.match(/save\s+(?:up\s+to\s+)?(\d{1,2})%/i) ?? fullText.match(/(\d{1,2})%\s+(?:off|discount)/i);
  const maxAnnualDiscountPercent = discountMatch ? Number(discountMatch[1]) : null;
  const hasAnnualDiscount =
    maxAnnualDiscountPercent !== null || /\b(billed annually|annual billing|yearly)\b/i.test(fullText);

  const hasUsageBasedPricing =
    /\b(pay[- ]as[- ]you[- ]go|per\s+1,?000|per\s+request|per\s+credit|usage[- ]based|metered)\b/i.test(
      fullText
    );

  // Extract plans via heading-anchored card heuristics + JSON-LD Offers fallback
  const plans = extractTierCards($, primaryCurrency);
  if (plans.length === 0) {
    plans.push(...extractJsonLdOffers($, primaryCurrency));
  }

  const hasFreeTier =
    plans.some((p) => p.billingModel === 'free' || p.monthlyPrice === 0) ||
    /\bfree\s+forever\b|\bstart\s+for\s+free\b/i.test(fullText);

  const hasEnterpriseCustomTier =
    plans.some((p) => p.billingModel === 'custom_enterprise') ||
    /\bcontact\s+sales\b|\bcustom\s+pricing\b/i.test(fullText);

  const fingerprint = computePricingFingerprint({
    plans,
    hasFreeTier,
    hasAnnualDiscount,
    maxAnnualDiscountPercent,
    hasEnterpriseCustomTier,
  });

  return {
    url,
    domain,
    reachable: true,
    httpStatus: status,
    pageTitle,
    hasFreeTier,
    hasAnnualDiscount,
    maxAnnualDiscountPercent,
    hasEnterpriseCustomTier,
    hasUsageBasedPricing,
    currenciesDetected,
    plans,
    fingerprint,
    capturedAt: new Date().toISOString(),
  };
}

function extractTierCards($: cheerio.CheerioAPI, defaultCurrency: string): PricingTier[] {
  const seenNames = new Set<string>();
  const tiers: PricingTier[] = [];

  $('h1, h2, h3, h4, [data-plan], [class*="plan-name"], [class*="tier-name"]').each((_, headingEl) => {
    const rawName = $(headingEl).text().replace(/\s+/g, ' ').trim();
    if (!rawName || rawName.length > 32) return;

    // Clean badges like "Pro Most Popular" -> "Pro"
    const cleanedName = rawName.replace(/\s*(most popular|recommended|best value|popular|new)$/i, '').trim();
    if (!KNOWN_TIER_NAMES.test(cleanedName)) return;

    const key = cleanedName.toLowerCase();
    if (seenNames.has(key)) return;

    // Climb up 1-3 parent containers to find the enclosing pricing card without grabbing the whole grid
    let card = $(headingEl).parent();
    for (let depth = 0; depth < 3; depth++) {
      const parent = card.parent();
      if (!parent.length) break;
      const siblingHeadings = parent
        .find('h2, h3, h4')
        .toArray()
        .filter((el) => KNOWN_TIER_NAMES.test($(el).text().replace(/\s*(most popular|recommended|best value|popular|new)$/i, '').trim()));
      if (siblingHeadings.length > 1) break;
      card = parent;
    }

    const cardText = card.text().replace(/\s+/g, ' ').trim();
    const priceInfo = parseCardPrice(cardText, cleanedName, defaultCurrency);
    const features = card
      .find('li')
      .toArray()
      .map((li) => $(li).text().replace(/\s+/g, ' ').trim())
      .filter((t) => t.length >= 3 && t.length <= 140)
      .slice(0, 12);

    const ctaEl = card.find('a, button').first();
    const ctaText = ctaEl.text().replace(/\s+/g, ' ').trim().slice(0, 60);
    const hasFreeTrial = /\bfree\s+trial\b|\btry\s+free\b|\b\d+[- ]day\s+trial\b/i.test(cardText);

    seenNames.add(key);
    tiers.push({
      name: cleanedName,
      monthlyPrice: priceInfo.monthlyPrice,
      annualMonthlyEquivalent: priceInfo.annualPrice,
      currency: priceInfo.currency,
      billingModel: priceInfo.billingModel,
      hasFreeTrial,
      ctaText,
      features,
    });
  });

  return tiers;
}

function parseCardPrice(
  cardText: string,
  planName: string,
  defaultCurrency: string
): {
  monthlyPrice: number | null;
  annualPrice: number | null;
  currency: string;
  billingModel: PricingTier['billingModel'];
} {
  const isEnterpriseName = /^(enterprise|custom)$/i.test(planName);
  const hasCustomText = /\b(contact\s+sales|custom\s+pricing|talk\s+to\s+sales|let'?s\s+talk|get\s+a\s+quote)\b/i.test(
    cardText
  );

  const moneyMatches = Array.from(
    cardText.matchAll(/(CA\$|A\$|\$|€|£)\s*(\d{1,5}(?:,\d{3})*(?:\.\d{1,2})?)/g)
  );

  if (moneyMatches.length === 0) {
    if (isEnterpriseName || hasCustomText) {
      return {
        monthlyPrice: null,
        annualPrice: null,
        currency: defaultCurrency,
        billingModel: 'custom_enterprise',
      };
    }
    if (/^free$/i.test(planName) || /\bfree\b/i.test(cardText)) {
      return { monthlyPrice: 0, annualPrice: 0, currency: defaultCurrency, billingModel: 'free' };
    }
    return { monthlyPrice: null, annualPrice: null, currency: defaultCurrency, billingModel: 'flat' };
  }

  const currency = CURRENCY_MAP[moneyMatches[0][1]] ?? defaultCurrency;
  const amounts = moneyMatches
    .map((m) => Number(m[2].replace(/,/g, '')))
    .filter((n) => Number.isFinite(n));

  const primaryAmount = amounts[0] ?? null;
  const secondaryAmount = amounts.length > 1 && amounts[1] !== primaryAmount ? amounts[1] : null;

  let monthlyPrice = primaryAmount;
  let annualPrice: number | null = null;
  if (primaryAmount !== null && secondaryAmount !== null && secondaryAmount < primaryAmount * 2) {
    monthlyPrice = Math.max(primaryAmount, secondaryAmount);
    annualPrice = Math.min(primaryAmount, secondaryAmount);
  }

  let billingModel: PricingTier['billingModel'] = 'flat';
  if (monthlyPrice === 0) billingModel = 'free';
  else if (/\bper\s+(user|seat|member|editor|agent)\b|\/\s*(user|seat|member)\b/i.test(cardText)) {
    billingModel = 'per_seat';
  } else if (/\bper\s+(1,?000|request|credit|event|gb)\b/i.test(cardText)) {
    billingModel = 'usage_based';
  }

  return { monthlyPrice, annualPrice, currency, billingModel };
}

function extractJsonLdOffers($: cheerio.CheerioAPI, defaultCurrency: string): PricingTier[] {
  const tiers: PricingTier[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const raw = $(el).html();
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const offers = Array.isArray(parsed.offers) ? parsed.offers : [];
      for (const offer of offers) {
        if (!offer || typeof offer !== 'object') continue;
        const o = offer as Record<string, unknown>;
        const name = typeof o.name === 'string' ? o.name.trim() : '';
        const price = typeof o.price === 'number' ? o.price : Number(o.price);
        if (!name) continue;
        tiers.push({
          name,
          monthlyPrice: Number.isFinite(price) ? price : null,
          annualMonthlyEquivalent: null,
          currency: typeof o.priceCurrency === 'string' ? o.priceCurrency : defaultCurrency,
          billingModel: price === 0 ? 'free' : 'flat',
          hasFreeTrial: false,
          ctaText: '',
          features: [],
        });
      }
    } catch {
      // Ignore invalid JSON-LD
    }
  });
  return tiers;
}

function detectCurrencies(text: string): string[] {
  const found: string[] = [];
  if (/\$/.test(text)) found.push('USD');
  if (/€/.test(text)) found.push('EUR');
  if (/£/.test(text)) found.push('GBP');
  return found.length > 0 ? found : ['USD'];
}

function computePricingFingerprint(payload: unknown): string {
  const str = JSON.stringify(payload);
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export async function analyzePricingPage(
  targetUrl: string,
  options: { timeoutMs?: number } = {}
): Promise<PricingPageSnapshot> {
  const res = await safeFetchText(targetUrl, { timeoutMs: options.timeoutMs ?? 12_000 });
  if (!res.ok && !res.body) {
    return {
      url: targetUrl,
      domain: targetUrl,
      reachable: false,
      httpStatus: res.status,
      pageTitle: '',
      hasFreeTier: false,
      hasAnnualDiscount: false,
      maxAnnualDiscountPercent: null,
      hasEnterpriseCustomTier: false,
      hasUsageBasedPricing: false,
      currenciesDetected: [],
      plans: [],
      fingerprint: '00000000',
      capturedAt: new Date().toISOString(),
      error: res.error ?? `HTTP ${res.status}`,
    };
  }
  return extractPricingFromHtml(res.finalUrl, res.body, res.status);
}

export function diffPricingSnapshots(
  previous: PricingPageSnapshot | null | undefined,
  current: PricingPageSnapshot
): PricingDiffReport {
  if (!previous) {
    return {
      url: current.url,
      changed: false,
      changeCount: 0,
      events: [],
      current,
    };
  }

  const events: PricingChangeEvent[] = [];
  const prevMap = new Map(previous.plans.map((p) => [p.name.toLowerCase(), p]));
  const currMap = new Map(current.plans.map((p) => [p.name.toLowerCase(), p]));

  for (const [key, currPlan] of currMap) {
    const prevPlan = prevMap.get(key);
    if (!prevPlan) {
      events.push({
        type: 'plan_added',
        planName: currPlan.name,
        before: null,
        after: currPlan.monthlyPrice,
        summary: `Added new plan "${currPlan.name}" (${currPlan.monthlyPrice !== null ? `${currPlan.currency} ${currPlan.monthlyPrice}/mo` : currPlan.billingModel})`,
      });
      continue;
    }

    if (prevPlan.monthlyPrice !== currPlan.monthlyPrice) {
      events.push({
        type: 'monthly_price_changed',
        planName: currPlan.name,
        before: prevPlan.monthlyPrice,
        after: currPlan.monthlyPrice,
        summary: `Plan "${currPlan.name}" monthly price changed from ${prevPlan.monthlyPrice ?? 'custom'} to ${currPlan.monthlyPrice ?? 'custom'} ${currPlan.currency}`,
      });
    }

    if (prevPlan.annualMonthlyEquivalent !== currPlan.annualMonthlyEquivalent) {
      events.push({
        type: 'annual_price_changed',
        planName: currPlan.name,
        before: prevPlan.annualMonthlyEquivalent,
        after: currPlan.annualMonthlyEquivalent,
        summary: `Plan "${currPlan.name}" annual monthly-equivalent price changed from ${prevPlan.annualMonthlyEquivalent ?? 'N/A'} to ${currPlan.annualMonthlyEquivalent ?? 'N/A'} ${currPlan.currency}`,
      });
    }

    if (prevPlan.features.join('|') !== currPlan.features.join('|')) {
      events.push({
        type: 'features_changed',
        planName: currPlan.name,
        before: prevPlan.features.length,
        after: currPlan.features.length,
        summary: `Plan "${currPlan.name}" feature bullets updated (${prevPlan.features.length} -> ${currPlan.features.length} items)`,
      });
    }
  }

  for (const [key, prevPlan] of prevMap) {
    if (!currMap.has(key)) {
      events.push({
        type: 'plan_removed',
        planName: prevPlan.name,
        before: prevPlan.monthlyPrice,
        after: null,
        summary: `Removed plan "${prevPlan.name}"`,
      });
    }
  }

  if (previous.hasFreeTier !== current.hasFreeTier) {
    events.push({
      type: 'free_tier_changed',
      before: previous.hasFreeTier,
      after: current.hasFreeTier,
      summary: current.hasFreeTier ? 'Free tier introduced' : 'Free tier removed',
    });
  }

  if (previous.hasEnterpriseCustomTier !== current.hasEnterpriseCustomTier) {
    events.push({
      type: 'enterprise_tier_changed',
      before: previous.hasEnterpriseCustomTier,
      after: current.hasEnterpriseCustomTier,
      summary: current.hasEnterpriseCustomTier
        ? 'Custom Enterprise tier added'
        : 'Custom Enterprise tier removed',
    });
  }

  return {
    url: current.url,
    changed: events.length > 0,
    changeCount: events.length,
    events,
    current,
  };
}
