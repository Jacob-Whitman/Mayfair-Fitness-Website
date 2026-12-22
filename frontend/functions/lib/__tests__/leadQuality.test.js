/**
 * Tests for the lead-quality gate (leadQuality.js).
 *
 * Run: yarn test:quality
 */
import { describe, it, expect } from 'vitest';
import {
  assessLeadQuality,
  isSuspiciousPhone,
  FLAG,
  FAST_SUBMIT_MS,
  SPIKE_THRESHOLD,
} from '../leadQuality.js';

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Minimal mock for Cloudflare D1.
 *
 * @param {{ emailCount?: number, gclidCount?: number, locationCount?: number }} counts
 *   Controls what each parameterised SELECT COUNT(*) returns.
 */
function mockDb({ emailCount = 0, gclidCount = 0, locationCount = 0 } = {}) {
  return {
    prepare(sql) {
      return {
        bind() {
          return {
            first() {
              if (sql.includes('json_extract')) return Promise.resolve({ cnt: gclidCount });
              if (sql.includes('location_id'))  return Promise.resolve({ cnt: locationCount });
              return Promise.resolve({ cnt: emailCount }); // email query
            },
          };
        },
      };
    },
  };
}

/** Canonical clean validated data. */
const CLEAN_DATA = {
  firstName:    'Jane',
  lastName:     'Smith',
  email:        'jane@example.com',
  phone:        '8565551234',
  dateOfBirth:  '1990-01-15',
  sex:          'Female',
  locationId:   'mayfair-fitness-philadelphia',
  consentEmail: true,
  consentSms:   false,
  source:       'Website Free Pass',
};

const CLEAN_BODY = {
  company:     '',
  website:     '',
  time_on_page: 30_000, // 30 s — well above threshold
};

// ─── isSuspiciousPhone ───────────────────────────────────────────────────────

describe('isSuspiciousPhone', () => {
  it('returns false for a normal US number', () => {
    expect(isSuspiciousPhone('8565551234')).toBe(false);
    expect(isSuspiciousPhone('2015678901')).toBe(false);
  });

  it('flags all-same-digit numbers', () => {
    expect(isSuspiciousPhone('1111111111')).toBe(true);
    expect(isSuspiciousPhone('5555555555')).toBe(true);
    expect(isSuspiciousPhone('0000000000')).toBe(true);
  });

  it('flags NANP reserved 555-01xx fictional numbers', () => {
    expect(isSuspiciousPhone('8005550100')).toBe(true);
    expect(isSuspiciousPhone('2125550199')).toBe(true);
  });

  it('does not flag a real 555-exchange number outside the reserved block', () => {
    // NXX-555-1234 is a real assigned NPA-NXX in many area codes
    expect(isSuspiciousPhone('8565551234')).toBe(false);
  });

  it('returns false for wrong length', () => {
    expect(isSuspiciousPhone('856123')).toBe(false);
    expect(isSuspiciousPhone('')).toBe(false);
    expect(isSuspiciousPhone(null)).toBe(false);
  });
});

// ─── assessLeadQuality ───────────────────────────────────────────────────────

describe('assessLeadQuality', () => {
  // ── 1. Valid lead ──────────────────────────────────────────────────────────
  it('qualifies a clean lead with no flags', async () => {
    const env = { DB: mockDb() };
    const result = await assessLeadQuality(env, CLEAN_BODY, CLEAN_DATA, null);

    expect(result.qualified).toBe(true);
    expect(result.flags).toEqual([]);
  });

  it('qualifies a clean lead even when DB is absent', async () => {
    const result = await assessLeadQuality({}, CLEAN_BODY, CLEAN_DATA, null);

    expect(result.qualified).toBe(true);
    expect(result.flags).toEqual([]);
  });

  // ── 2. Duplicate email ─────────────────────────────────────────────────────
  it('flags a duplicate email', async () => {
    const env = { DB: mockDb({ emailCount: 1 }) };
    const result = await assessLeadQuality(env, CLEAN_BODY, CLEAN_DATA, null);

    expect(result.qualified).toBe(false);
    expect(result.flags).toContain(FLAG.DUPLICATE_EMAIL);
  });

  it('does not flag a first-time email', async () => {
    const env = { DB: mockDb({ emailCount: 0 }) };
    const result = await assessLeadQuality(env, CLEAN_BODY, CLEAN_DATA, null);

    expect(result.flags).not.toContain(FLAG.DUPLICATE_EMAIL);
  });

  // ── 3. Suspicious phone ────────────────────────────────────────────────────
  it('flags an all-same-digit phone', async () => {
    const env = { DB: mockDb() };
    const data = { ...CLEAN_DATA, phone: '2222222222' };
    const result = await assessLeadQuality(env, CLEAN_BODY, data, null);

    expect(result.qualified).toBe(false);
    expect(result.flags).toContain(FLAG.SUSPICIOUS_PHONE);
  });

  it('flags a reserved 555-01xx fictional phone', async () => {
    const env = { DB: mockDb() };
    const data = { ...CLEAN_DATA, phone: '8005550100' };
    const result = await assessLeadQuality(env, CLEAN_BODY, data, null);

    expect(result.flags).toContain(FLAG.SUSPICIOUS_PHONE);
  });

  it('does not flag a normal US phone', async () => {
    const env = { DB: mockDb() };
    const result = await assessLeadQuality(env, CLEAN_BODY, CLEAN_DATA, null);

    expect(result.flags).not.toContain(FLAG.SUSPICIOUS_PHONE);
  });

  // ── 4. Honeypot ────────────────────────────────────────────────────────────
  it('flags when the company honeypot is filled', async () => {
    const env = { DB: mockDb() };
    const body = { ...CLEAN_BODY, company: 'ACME Corp' };
    const result = await assessLeadQuality(env, body, CLEAN_DATA, null);

    expect(result.qualified).toBe(false);
    expect(result.flags).toContain(FLAG.HONEYPOT);
  });

  it('flags when the website honeypot is filled', async () => {
    const env = { DB: mockDb() };
    const body = { ...CLEAN_BODY, website: 'http://bot.example.com' };
    const result = await assessLeadQuality(env, body, CLEAN_DATA, null);

    expect(result.flags).toContain(FLAG.HONEYPOT);
  });

  it('does not flag when honeypots are empty strings', async () => {
    const env = { DB: mockDb() };
    const result = await assessLeadQuality(env, CLEAN_BODY, CLEAN_DATA, null);

    expect(result.flags).not.toContain(FLAG.HONEYPOT);
  });

  // ── 5. Fast submission ─────────────────────────────────────────────────────
  it('flags a submission faster than FAST_SUBMIT_MS', async () => {
    const env = { DB: mockDb() };
    const body = { ...CLEAN_BODY, time_on_page: FAST_SUBMIT_MS - 1 };
    const result = await assessLeadQuality(env, body, CLEAN_DATA, null);

    expect(result.qualified).toBe(false);
    expect(result.flags).toContain(FLAG.FAST_SUBMIT);
  });

  it('does not flag a submission at exactly FAST_SUBMIT_MS', async () => {
    const env = { DB: mockDb() };
    const body = { ...CLEAN_BODY, time_on_page: FAST_SUBMIT_MS };
    const result = await assessLeadQuality(env, body, CLEAN_DATA, null);

    expect(result.flags).not.toContain(FLAG.FAST_SUBMIT);
  });

  it('ignores time_on_page when not a number', async () => {
    const env = { DB: mockDb() };
    const body = { ...CLEAN_BODY, time_on_page: 'fast' };
    const result = await assessLeadQuality(env, body, CLEAN_DATA, null);

    expect(result.flags).not.toContain(FLAG.FAST_SUBMIT);
  });

  // ── 6. Duplicate GCLID ────────────────────────────────────────────────────
  it('flags a reused GCLID', async () => {
    const env = { DB: mockDb({ gclidCount: 1 }) };
    const result = await assessLeadQuality(env, CLEAN_BODY, CLEAN_DATA, 'EAIaIQobChMI_fake_gclid');

    expect(result.qualified).toBe(false);
    expect(result.flags).toContain(FLAG.DUPLICATE_GCLID);
  });

  it('does not flag when GCLID is null', async () => {
    const env = { DB: mockDb({ gclidCount: 99 }) }; // even if DB would return a match
    const result = await assessLeadQuality(env, CLEAN_BODY, CLEAN_DATA, null);

    expect(result.flags).not.toContain(FLAG.DUPLICATE_GCLID);
  });

  it('does not flag a first-use GCLID', async () => {
    const env = { DB: mockDb({ gclidCount: 0 }) };
    const result = await assessLeadQuality(env, CLEAN_BODY, CLEAN_DATA, 'EAIaIQobChMI_new_gclid');

    expect(result.flags).not.toContain(FLAG.DUPLICATE_GCLID);
  });

  // ── 7. Location spike-day ─────────────────────────────
  it('flags a location that has hit the daily spike threshold', async () => {
    const env = { DB: mockDb({ locationCount: SPIKE_THRESHOLD }) };
    const result = await assessLeadQuality(env, CLEAN_BODY, CLEAN_DATA, null);

    expect(result.qualified).toBe(false);
    expect(result.flags).toContain(FLAG.LOCATION_SPIKE);
  });

  it('does not flag a location one submission below the spike threshold', async () => {
    const env = { DB: mockDb({ locationCount: SPIKE_THRESHOLD - 1 }) };
    const result = await assessLeadQuality(env, CLEAN_BODY, CLEAN_DATA, null);

    expect(result.flags).not.toContain(FLAG.LOCATION_SPIKE);
  });

  it('does not run the location check when locationId is absent', async () => {
    const env = { DB: mockDb({ locationCount: SPIKE_THRESHOLD + 100 }) };
    const data = { ...CLEAN_DATA, locationId: '' };
    const result = await assessLeadQuality(env, CLEAN_BODY, data, null);

    expect(result.flags).not.toContain(FLAG.LOCATION_SPIKE);
  });

  // ── 8. Multiple flags ──────────────────────────────────────────────────────
  it('accumulates multiple flags and marks lead as unqualified', async () => {
    const env = { DB: mockDb({ emailCount: 1, gclidCount: 1 }) };
    const body = { ...CLEAN_BODY, company: 'spam', time_on_page: 500 };
    const data = { ...CLEAN_DATA, phone: '5555555555' };
    const result = await assessLeadQuality(env, body, data, 'reused-gclid');

    expect(result.qualified).toBe(false);
    expect(result.flags).toContain(FLAG.HONEYPOT);
    expect(result.flags).toContain(FLAG.FAST_SUBMIT);
    expect(result.flags).toContain(FLAG.SUSPICIOUS_PHONE);
    expect(result.flags).toContain(FLAG.DUPLICATE_EMAIL);
    expect(result.flags).toContain(FLAG.DUPLICATE_GCLID);
    expect(result.flags.length).toBe(5);
  });

  // ── 9. D1 error resilience ────────────────────────────────────────────────
  it('still qualifies the lead when D1 throws on all queries', async () => {
    const brokenDb = {
      prepare() {
        return {
          bind() {
            return { first() { return Promise.reject(new Error('D1 unavailable')); } };
          },
        };
      },
    };
    const env = { DB: brokenDb };
    const result = await assessLeadQuality(env, CLEAN_BODY, CLEAN_DATA, 'some-gclid');

    // Non-D1 signals are still checked (phone, honeypot, time_on_page)
    expect(result.flags).not.toContain(FLAG.DUPLICATE_EMAIL);
    expect(result.flags).not.toContain(FLAG.DUPLICATE_GCLID);
    expect(result.flags).not.toContain(FLAG.LOCATION_SPIKE);
  });
});
