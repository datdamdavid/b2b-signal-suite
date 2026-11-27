export interface EmailValidationResult {
  email: string;
  autocorrect?: string;
  deliverability: 'DELIVERABLE' | 'UNDELIVERABLE' | 'RISKY';
  qualityScore: number;
  mailboxStatus: 'VERIFIED_DOMAIN' | 'HIGH_ENTROPY_RANDOM' | 'CATCHALL_SUSPECTED' | 'INVALID_DOMAIN';
  isValidFormat: { value: boolean; text: 'TRUE' | 'FALSE' };
  isFreeEmail: { value: boolean; text: 'TRUE' | 'FALSE' };
  isDisposableEmail: { value: boolean; text: 'TRUE' | 'FALSE' };
  isRoleEmail: { value: boolean; text: 'TRUE' | 'FALSE' };
  isCatchallEmail: { value: boolean; text: 'TRUE' | 'FALSE' };
  isMxFound: { value: boolean; text: 'TRUE' | 'FALSE' };
  mxRecords: Array<{ host: string; priority: number }>;
  checkedAt: string;
}

const COMMON_TYPOS: Record<string, string> = {
  'gmai.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmaill.com': 'hotmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'outloo.com': 'outlook.com',
  'iclud.com': 'icloud.com',
  'icoud.com': 'icloud.com',
  'prtonmail.com': 'protonmail.com',
};

const FREE_PROVIDERS = new Set([
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'aol.com',
  'protonmail.com',
  'proton.me',
  'zoho.com',
  'mail.com',
  'gmx.com',
  'yandex.com',
]);

const DISPOSABLE_PROVIDERS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  'guerrillamail.net',
  'guerrillamail.org',
  '10minutemail.com',
  '10minutemail.net',
  'tempmail.com',
  'temp-mail.org',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
  'trashmail.com',
  'trashmail.net',
  'sharklasers.com',
  'getairmail.com',
  'dispostable.com',
  'throwawaymail.com',
  'burnermail.io',
  'fakemailgenerator.com',
  'nada.ltd',
  'inboxkitten.com',
  'generator.email',
  'tempail.com',
]);

const ROLE_PREFIXES = new Set([
  'admin',
  'administrator',
  'support',
  'sales',
  'info',
  'billing',
  'contact',
  'hello',
  'help',
  'media',
  'marketing',
  'careers',
  'jobs',
  'press',
  'hr',
  'legal',
  'abuse',
  'postmaster',
  'security',
  'team',
  'general',
  'feedback',
]);

// Detect pseudo-random gibberish strings (e.g. asdfjkl99999, xq7v9z2m)
function calculateStringEntropy(str: string): number {
  const clean = str.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!clean || clean.length < 5) return 0;
  
  // High consonant clustering or digit clusters
  const consonantClusters = clean.match(/[bcdfghjklmnpqrstvwxyz]{5,}/g);
  const numberRuns = clean.match(/[0-9]{4,}/g);
  
  // Character frequency entropy
  const freq: Record<string, number> = {};
  for (const c of clean) freq[c] = (freq[c] || 0) + 1;
  let entropy = 0;
  for (const count of Object.values(freq)) {
    const p = count / clean.length;
    entropy -= p * Math.log2(p);
  }

  if (consonantClusters || numberRuns) entropy += 1.0;
  return entropy;
}

export async function validateEmail(emailInput: string): Promise<EmailValidationResult> {
  const email = (emailInput || '').trim().toLowerCase();
  const checkedAt = new Date().toISOString();

  // 1. Basic Format Validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isBasicPattern = emailRegex.test(email) && email.length <= 254;

  if (!isBasicPattern || !email.includes('@')) {
    return {
      email,
      deliverability: 'UNDELIVERABLE',
      qualityScore: 0.0,
      mailboxStatus: 'INVALID_DOMAIN',
      isValidFormat: { value: false, text: 'FALSE' },
      isFreeEmail: { value: false, text: 'FALSE' },
      isDisposableEmail: { value: false, text: 'FALSE' },
      isRoleEmail: { value: false, text: 'FALSE' },
      isCatchallEmail: { value: false, text: 'FALSE' },
      isMxFound: { value: false, text: 'FALSE' },
      mxRecords: [],
      checkedAt,
    };
  }

  const [localPart, domain] = email.split('@');
  if (localPart.length > 64 || domain.length > 255 || domain.startsWith('.') || domain.endsWith('.')) {
    return {
      email,
      deliverability: 'UNDELIVERABLE',
      qualityScore: 0.0,
      mailboxStatus: 'INVALID_DOMAIN',
      isValidFormat: { value: false, text: 'FALSE' },
      isFreeEmail: { value: false, text: 'FALSE' },
      isDisposableEmail: { value: false, text: 'FALSE' },
      isRoleEmail: { value: false, text: 'FALSE' },
      isCatchallEmail: { value: false, text: 'FALSE' },
      isMxFound: { value: false, text: 'FALSE' },
      mxRecords: [],
      checkedAt,
    };
  }

  // 2. Autocorrect typos
  const autocorrectDomain = COMMON_TYPOS[domain];
  const autocorrect = autocorrectDomain ? `${localPart}@${autocorrectDomain}` : undefined;

  // 3. Flags
  const isFree = FREE_PROVIDERS.has(domain);
  const isDisposable = DISPOSABLE_PROVIDERS.has(domain);
  const isRole = ROLE_PREFIXES.has(localPart);

  // 4. DNS-over-HTTPS MX Record Verification (using Cloudflare DoH)
  const mxRecords: Array<{ host: string; priority: number }> = [];
  let isMxFound = false;

  try {
    const dohUrl = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`;
    const res = await fetch(dohUrl, {
      headers: { Accept: 'application/dns-json' },
    });

    if (res.ok) {
      const data = await res.json() as { Answer?: Array<{ data: string }> };
      if (data.Answer && data.Answer.length > 0) {
        // Filter out null MX ("0 .")
        const validAnswers = data.Answer.filter(a => (a.data || '').trim() !== '0 .');
        if (validAnswers.length > 0) {
          isMxFound = true;
          for (const ans of validAnswers) {
            const parts = (ans.data || '').split(' ');
            if (parts.length >= 2) {
              mxRecords.push({
                priority: parseInt(parts[0], 10) || 10,
                host: parts.slice(1).join(' ').replace(/\.$/, ''),
              });
            } else {
              mxRecords.push({ priority: 10, host: ans.data.replace(/\.$/, '') });
            }
          }
        }
      }
    }
  } catch {
    // Fail safe on network error
  }

  // 5. Local-part Entropy & Catchall Heuristics
  const entropy = calculateStringEntropy(localPart);
  const isHighEntropy = entropy >= 3.4 || /[bcdfghjklmnpqrstvwxyz]{6,}/i.test(localPart) || /[0-9]{5,}/.test(localPart);
  
  let mailboxStatus: 'VERIFIED_DOMAIN' | 'HIGH_ENTROPY_RANDOM' | 'CATCHALL_SUSPECTED' | 'INVALID_DOMAIN' = 'VERIFIED_DOMAIN';
  if (!isMxFound) {
    mailboxStatus = 'INVALID_DOMAIN';
  } else if (isHighEntropy) {
    mailboxStatus = 'HIGH_ENTROPY_RANDOM';
  }

  // 6. Deliverability & Quality Score Calculation
  let qualityScore = 0.5;
  let deliverability: 'DELIVERABLE' | 'UNDELIVERABLE' | 'RISKY' = 'DELIVERABLE';

  if (!isMxFound && !autocorrect) {
    deliverability = 'UNDELIVERABLE';
    qualityScore = 0.05;
  } else if (isDisposable) {
    deliverability = 'RISKY';
    qualityScore = 0.15;
  } else if (isHighEntropy) {
    deliverability = 'RISKY';
    qualityScore = 0.25;
  } else if (autocorrect) {
    deliverability = 'RISKY';
    qualityScore = 0.35;
  } else if (isRole) {
    deliverability = 'RISKY';
    qualityScore = 0.65;
  } else if (isFree) {
    deliverability = 'DELIVERABLE';
    qualityScore = 0.85;
  } else {
    deliverability = 'DELIVERABLE';
    qualityScore = 0.98;
  }

  return {
    email,
    autocorrect,
    deliverability,
    qualityScore: Math.round(qualityScore * 100) / 100,
    mailboxStatus,
    isValidFormat: { value: true, text: 'TRUE' },
    isFreeEmail: { value: isFree, text: isFree ? 'TRUE' : 'FALSE' },
    isDisposableEmail: { value: isDisposable, text: isDisposable ? 'TRUE' : 'FALSE' },
    isRoleEmail: { value: isRole, text: isRole ? 'TRUE' : 'FALSE' },
    isCatchallEmail: { value: false, text: 'FALSE' },
    isMxFound: { value: isMxFound, text: isMxFound ? 'TRUE' : 'FALSE' },
    mxRecords,
    checkedAt,
  };
}
