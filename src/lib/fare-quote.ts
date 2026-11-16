import { effectiveOff, getFare, type StationName } from "@/data/fares";
import type { Party } from "@/lib/fare-search";

export const partyRates = [
  { key: "adults", off: 0 },
  { key: "students", off: 0.4 },
  { key: "half", off: 0.5 },
] as const;

export function sen(amount: number) {
  return Math.round(amount * 100) / 100;
}

export interface QuoteLine {
  key: (typeof partyRates)[number]["key"];
  count: number;
  off: number;
  each: number;
  amount: number;
}

export interface QuoteBreakdown {
  fare: number;
  lines: QuoteLine[];
  total: number;
  baseTotal: number;
  discounted: boolean;
  /** Difference between the concession total and the total after the launch rate. */
  saving: number;
}

interface QuoteInput {
  from: StationName;
  to: StationName;
  party: Party;
  isMalaysian: boolean;
  promoActive: boolean;
}

/** Starting fare split into the lines that add up to `total`. Null when there is no fare or nobody to charge. */
export function quoteLines({ from, to, party, isMalaysian, promoActive }: QuoteInput): QuoteBreakdown | null {
  const fare = getFare(from, to);
  if (fare == null) return null;
  const people = party.adults + party.students + party.half;
  if (people === 0) return null;

  const priced = partyRates.map((rate) => {
    const count = party[rate.key];
    const off = effectiveOff(rate.off, isMalaysian, promoActive);
    const each = sen(fare * (1 - off));
    const baseEach = sen(fare * (1 - rate.off));
    return {
      key: rate.key,
      count,
      off,
      each,
      amount: sen(each * count),
      baseAmount: sen(baseEach * count),
    };
  });

  const total = sen(priced.reduce((sum, line) => sum + line.amount, 0));
  const baseTotal = sen(priced.reduce((sum, line) => sum + line.baseAmount, 0));

  return {
    fare,
    lines: priced
      .filter((line) => line.count > 0)
      .map(({ key, count, off, each, amount }) => ({ key, count, off, each, amount })),
    total,
    baseTotal,
    discounted: total < baseTotal,
    saving: sen(baseTotal - total),
  };
}

/** Starting fare for the party in `q`. Null when there is no fare or nobody to charge. */
export function quoteTrip(input: QuoteInput) {
  const quote = quoteLines(input);
  if (!quote) return null;
  return { total: quote.total, baseTotal: quote.baseTotal, discounted: quote.discounted };
}
