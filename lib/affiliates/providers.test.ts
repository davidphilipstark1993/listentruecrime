import { describe, expect, it } from 'vitest'
import {
  affiliateUrlWarning,
  amazonSearchUrl,
  deriveUsAmazonUrl,
  isUsTimeZone,
  marketplaceFromCountry,
  requiredStatementsFor,
  resolveUsAmazonUrl,
  validateAffiliateUrl,
  validateMarketplaceUrl,
} from './providers'
import { extractAffiliateSlugs } from './mdx'
import { affiliateProductLinkSchema, affiliateProductSchema } from './schema'

// Example URLs below are structural test fixtures only (made-up tag
// "example-21"), never real Associates links.

describe('validateAffiliateUrl', () => {
  it('accepts Amazon UK and short links', () => {
    expect(validateAffiliateUrl('amazon', 'https://www.amazon.co.uk/dp/0000000000?tag=example-21')).toBeNull()
    expect(validateAffiliateUrl('amazon', 'https://amzn.to/abc123')).toBeNull()
    expect(validateAffiliateUrl('amazon', 'https://link.amazon/B0example')).toBeNull()
  })

  it('rejects other hosts, lookalikes and http', () => {
    expect(validateAffiliateUrl('amazon', 'https://example.com/dp/1')).toMatch(/Amazon link/)
    expect(validateAffiliateUrl('amazon', 'https://amazon.co.uk.evil.com/dp/1')).toMatch(/Amazon link/)
    expect(validateAffiliateUrl('amazon', 'https://notamazon.co.uk/dp/1')).toMatch(/Amazon link/)
    expect(validateAffiliateUrl('amazon', 'https://link.amazon.evil.com/x')).toMatch(/Amazon link/)
    expect(validateAffiliateUrl('amazon', 'http://www.amazon.co.uk/dp/1')).toMatch(/https/)
    expect(validateAffiliateUrl('amazon', 'not a url')).toMatch(/full URL/)
  })

  it('rejects unknown providers', () => {
    expect(validateAffiliateUrl('ebay', 'https://www.ebay.co.uk/itm/1')).toBe('Unknown provider')
  })

  it('accepts Audible hosts for the audible provider only', () => {
    expect(validateAffiliateUrl('audible', 'https://www.audible.co.uk/pd/x?tag=example-21')).toBeNull()
    expect(validateAffiliateUrl('amazon', 'https://www.audible.co.uk/pd/x')).toMatch(/Amazon link/)
  })
})

describe('validateMarketplaceUrl', () => {
  it('accepts each marketplace host for its own marketplace', () => {
    expect(validateMarketplaceUrl('uk', 'https://www.amazon.co.uk/dp/0000000000?tag=example-21')).toBeNull()
    expect(validateMarketplaceUrl('us', 'https://www.amazon.com/dp/0000000000?tag=example-20')).toBeNull()
    expect(validateMarketplaceUrl('ca', 'https://www.amazon.ca/dp/0000000000?tag=example-20')).toBeNull()
    expect(validateMarketplaceUrl('au', 'https://www.amazon.com.au/dp/0000000000?tag=example-22')).toBeNull()
    expect(validateMarketplaceUrl('ie', 'https://www.amazon.ie/dp/0000000000?tag=example-21')).toBeNull()
  })

  it('rejects another marketplace host, lookalikes and http', () => {
    expect(validateMarketplaceUrl('us', 'https://www.amazon.co.uk/dp/0000000000')).toMatch(/United States/)
    expect(validateMarketplaceUrl('uk', 'https://www.amazon.com/dp/0000000000')).toMatch(/United Kingdom/)
    expect(validateMarketplaceUrl('au', 'https://www.amazon.com.au.evil.com/dp/1')).toMatch(/Australia/)
    expect(validateMarketplaceUrl('ca', 'https://notamazon.ca/dp/1')).toMatch(/Canada/)
    expect(validateMarketplaceUrl('ie', 'http://www.amazon.ie/dp/1')).toMatch(/https/)
    expect(validateMarketplaceUrl('ie', 'not a url')).toMatch(/full URL/)
  })

  it('rejects unknown marketplaces', () => {
    expect(validateMarketplaceUrl('nz', 'https://www.amazon.com.au/dp/1')).toBe('Unknown marketplace')
  })
})

describe('marketplaceFromCountry', () => {
  it('maps visitor countries to marketplaces', () => {
    expect(marketplaceFromCountry('GB')).toBe('uk')
    expect(marketplaceFromCountry('US')).toBe('us')
    expect(marketplaceFromCountry('CA')).toBe('ca')
    expect(marketplaceFromCountry('AU')).toBe('au')
    expect(marketplaceFromCountry('IE')).toBe('ie')
  })

  it('sends New Zealand visitors to the AU link and everyone else to the UK default', () => {
    expect(marketplaceFromCountry('NZ')).toBe('au')
    expect(marketplaceFromCountry('ZA')).toBe('uk')
    expect(marketplaceFromCountry(null)).toBe('uk')
    expect(marketplaceFromCountry(undefined)).toBe('uk')
    expect(marketplaceFromCountry('')).toBe('uk')
  })
})

describe('affiliateUrlWarning', () => {
  it('warns on an ordinary Amazon URL but not an Associates one', () => {
    expect(affiliateUrlWarning('amazon', 'https://www.amazon.co.uk/dp/0000000000')).toMatch(/ordinary Amazon link/)
    expect(affiliateUrlWarning('amazon', 'https://www.amazon.co.uk/dp/0000000000?tag=example-21')).toBeNull()
    expect(affiliateUrlWarning('amazon', 'https://amzn.to/abc123')).toBeNull()
    expect(affiliateUrlWarning('amazon', 'https://link.amazon/B0example')).toBeNull()
  })

  it('warns on marketplace links without a tag, in any marketplace', () => {
    expect(affiliateUrlWarning('amazon', 'https://www.amazon.com/dp/0000000000')).toMatch(/ordinary Amazon link/)
    expect(affiliateUrlWarning('amazon', 'https://www.amazon.com.au/dp/0000000000?tag=example-22')).toBeNull()
  })
})

describe('requiredStatementsFor', () => {
  it('shows the shared Amazon statement once for Amazon + Audible', () => {
    expect(requiredStatementsFor(['amazon', 'audible', 'amazon'])).toHaveLength(1)
    expect(requiredStatementsFor([])).toEqual([])
  })
})

describe('extractAffiliateSlugs', () => {
  it('finds inline MDX product slugs', () => {
    const mdx = 'Intro\n\n<AffiliateProduct slug="helter-skelter" />\n\nText <AffiliateProduct variant="link" slug=\'in-cold-blood\'>x</AffiliateProduct>'
    expect(extractAffiliateSlugs(mdx)).toEqual(['helter-skelter', 'in-cold-blood'])
  })

  it('finds slugs listed in <FurtherReading>', () => {
    const mdx = '<FurtherReading slugs="the-five, people-who-eat-darkness,the-jigsaw-man" note="x" />\n<AffiliateProduct slug="the-five" />'
    expect(extractAffiliateSlugs(mdx)).toEqual(['the-five', 'people-who-eat-darkness', 'the-jigsaw-man'])
  })
})

describe('affiliateProductSchema', () => {
  const base = { slug: 'helter-skelter', provider: 'amazon', title: 'Helter Skelter' }

  it('keeps the affiliate URL exactly as supplied (bar surrounding whitespace)', () => {
    const url = 'https://www.amazon.co.uk/dp/0000000000/ref=xyz?tag=example-21&linkCode=ll1'
    const parsed = affiliateProductSchema.parse({ ...base, affiliate_url: `  ${url} ` })
    expect(parsed.affiliate_url).toBe(url)
  })

  it('refuses to make a product live without an affiliate URL', () => {
    expect(affiliateProductSchema.safeParse({ ...base, active: true }).success).toBe(false)
    expect(affiliateProductSchema.safeParse({ ...base, active: false }).success).toBe(true)
  })

  it('rejects a URL for the wrong provider', () => {
    expect(affiliateProductSchema.safeParse({ ...base, affiliate_url: 'https://example.com/x' }).success).toBe(false)
  })

  it('defaults featured to false and availability to unverified', () => {
    const parsed = affiliateProductSchema.parse(base)
    expect(parsed.is_featured).toBe(false)
    expect(parsed.availability_status).toBe('unverified')
  })

  it('accepts featured and availability values', () => {
    const parsed = affiliateProductSchema.parse({ ...base, is_featured: true, availability_status: 'available' })
    expect(parsed.is_featured).toBe(true)
    expect(parsed.availability_status).toBe('available')
  })

  it('rejects an unknown availability status', () => {
    expect(affiliateProductSchema.safeParse({ ...base, availability_status: 'in-stock' }).success).toBe(false)
  })
})

describe('affiliateProductLinkSchema', () => {
  it('accepts a marketplace link with a tag', () => {
    const parsed = affiliateProductLinkSchema.parse({
      marketplace: 'us',
      affiliate_url: 'https://www.amazon.com/dp/0000000000?tag=example-20',
      tracking_id: 'example-20',
    })
    expect(parsed.marketplace).toBe('us')
    expect(parsed.tracking_id).toBe('example-20')
  })

  it('rejects a URL for the wrong marketplace', () => {
    const result = affiliateProductLinkSchema.safeParse({
      marketplace: 'us',
      affiliate_url: 'https://www.amazon.co.uk/dp/0000000000?tag=example-21',
    })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.flatten().fieldErrors.affiliate_url?.[0]).toMatch(/United States/)
  })

  it('rejects unknown marketplaces', () => {
    expect(affiliateProductLinkSchema.safeParse({ marketplace: 'nz', affiliate_url: 'https://www.amazon.com.au/dp/1' }).success).toBe(false)
  })
})

describe('resolveUsAmazonUrl', () => {
  const uk = 'https://www.amazon.co.uk/dp/0141182571?tag=stark0e5-21'

  it('never copies a UK ISBN or ASIN onto amazon.com', () => {
    const url = resolveUsAmazonUrl({ ukUrl: uk, usTag: 'ltc-us-20', title: 'In Cold Blood', creator: 'Truman Capote' })
    expect(url).toBe('https://www.amazon.com/s?k=In%20Cold%20Blood%20Truman%20Capote&tag=ltc-us-20')
    expect(url).not.toContain('/dp/')
    expect(deriveUsAmazonUrl(uk, 'ltc-us-20')).toBeNull()
  })

  it('uses a stored US ASIN when one is supplied', () => {
    expect(resolveUsAmazonUrl({
      ukUrl: uk,
      usTag: 'ltc-us-20',
      storedUsUrl: 'https://www.amazon.com/dp/0679745580?tag=stored-20',
      title: 'In Cold Blood',
    })).toBe('https://www.amazon.com/dp/0679745580?tag=stored-20')
  })

  it('tags a stored US URL that arrived without a tag', () => {
    expect(resolveUsAmazonUrl({
      ukUrl: uk,
      usTag: 'ltc-us-20',
      storedUsUrl: 'https://www.amazon.com/dp/0679745580',
    })).toBe('https://www.amazon.com/dp/0679745580?tag=ltc-us-20')
  })

  it('sends UK Audible pages to the tagged Amazon.com trial page', () => {
    expect(resolveUsAmazonUrl({
      ukUrl: 'https://www.amazon.co.uk/hz/audible/mlp?tag=stark0e5-21',
      usTag: 'ltc-us-20',
      title: 'Audible membership',
    })).toBe('https://www.amazon.com/hz/audible/mlp?tag=ltc-us-20')
  })

  it('returns null without a usable US tag', () => {
    expect(resolveUsAmazonUrl({ ukUrl: uk, usTag: '', title: 'In Cold Blood' })).toBeNull()
    expect(amazonSearchUrl('us', 'In Cold Blood', 'bad tag')).toBeNull()
  })
})

describe('isUsTimeZone', () => {
  it('recognises US zones and rejects UK ones', () => {
    expect(isUsTimeZone('America/New_York')).toBe(true)
    expect(isUsTimeZone('America/Los_Angeles')).toBe(true)
    expect(isUsTimeZone('Pacific/Honolulu')).toBe(true)
    expect(isUsTimeZone('Europe/London')).toBe(false)
    expect(isUsTimeZone('America/Toronto')).toBe(false)
  })
})
