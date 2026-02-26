const NEXTDNS_BASE = 'https://api.nextdns.io';

/**
 * Add domains to the NextDNS allowlist for a given profile.
 */
export async function addDomainsToAllowlist(
  profileId: string,
  apiKey: string,
  domains: string[]
): Promise<void> {
  const errors: string[] = [];

  for (const domain of domains) {
    const res = await fetch(`${NEXTDNS_BASE}/profiles/${profileId}/allowlist`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ id: domain, active: true }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => res.statusText);
      errors.push(`${domain}: ${text}`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Failed to allowlist some domains: ${errors.join('; ')}`);
  }
}

/**
 * Remove domains from the NextDNS allowlist for a given profile.
 */
export async function removeDomainsFromAllowlist(
  profileId: string,
  apiKey: string,
  domains: string[]
): Promise<void> {
  const errors: string[] = [];

  for (const domain of domains) {
    const res = await fetch(
      `${NEXTDNS_BASE}/profiles/${profileId}/allowlist/${encodeURIComponent(domain)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      }
    );

    if (!res.ok) {
      const text = await res.text().catch(() => res.statusText);
      errors.push(`${domain}: ${text}`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Failed to remove some domains: ${errors.join('; ')}`);
  }
}
