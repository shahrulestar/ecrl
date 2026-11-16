/** Adult single to KJ1 LRT Gombak. Source: Rapid KL integrated fare table, 12 Dec 2018. Amounts are sen. */
export const lrtStations = [
  { index: 2, code: "KJ2", name: "Taman Melati", slug: "taman-melati", cash: 130, cashless: 130 },
  { index: 3, code: "KJ3", name: "Wangsa Maju", slug: "wangsa-maju", cash: 190, cashless: 180 },
  { index: 4, code: "KJ4", name: "Sri Rampai", slug: "sri-rampai", cash: 210, cashless: 190 },
  { index: 5, code: "KJ5", name: "Setiawangsa", slug: "setiawangsa", cash: 280, cashless: 250 },
  { index: 6, code: "KJ6", name: "Jelatek", slug: "jelatek", cash: 310, cashless: 270 },
  { index: 7, code: "KJ7", name: "Dato' Keramat", slug: "dato-keramat", cash: 290, cashless: 260 },
  { index: 8, code: "KJ8", name: "Damai", slug: "damai", cash: 310, cashless: 270 },
  { index: 9, code: "KJ9", name: "Ampang Park", slug: "ampang-park", cash: 330, cashless: 290 },
  { index: 10, code: "KJ10", name: "KLCC", slug: "klcc", cash: 350, cashless: 310 },
  { index: 11, code: "KJ11", name: "Kampung Baru", slug: "kampung-baru", cash: 380, cashless: 330 },
  { index: 12, code: "KJ12", name: "Dang Wangi", slug: "dang-wangi", cash: 350, cashless: 310 },
  { index: 13, code: "KJ13", name: "Masjid Jamek", slug: "masjid-jamek", cash: 370, cashless: 320 },
  { index: 14, code: "KJ14", name: "Pasar Seni", slug: "pasar-seni", cash: 390, cashless: 340 },
  { index: 15, code: "KJ15", name: "KL Sentral", slug: "kl-sentral", cash: 420, cashless: 360 },
  { index: 16, code: "KJ16", name: "Bangsar", slug: "bangsar", cash: 440, cashless: 380 },
  { index: 17, code: "KJ17", name: "Abdullah Hukum", slug: "abdullah-hukum", cash: 440, cashless: 380 },
  { index: 18, code: "KJ18", name: "Kerinchi", slug: "kerinchi", cash: 400, cashless: 350 },
  { index: 19, code: "KJ19", name: "Universiti", slug: "universiti", cash: 410, cashless: 360 },
  { index: 20, code: "KJ20", name: "Taman Jaya", slug: "taman-jaya", cash: 360, cashless: 310 },
  { index: 21, code: "KJ21", name: "Asia Jaya", slug: "asia-jaya", cash: 370, cashless: 320 },
  { index: 22, code: "KJ22", name: "Taman Paramount", slug: "taman-paramount", cash: 380, cashless: 340 },
  { index: 23, code: "KJ23", name: "Taman Bahagia", slug: "taman-bahagia", cash: 400, cashless: 350 },
  { index: 24, code: "KJ24", name: "Kelana Jaya", slug: "kelana-jaya", cash: 410, cashless: 360 },
  { index: 25, code: "KJ25", name: "Lembah Subang", slug: "lembah-subang", cash: 430, cashless: 370 },
  { index: 26, code: "KJ26", name: "Ara Damansara", slug: "ara-damansara", cash: 450, cashless: 390 },
  { index: 27, code: "KJ27", name: "Glenmarie", slug: "glenmarie", cash: 470, cashless: 410 },
  { index: 28, code: "KJ28", name: "Subang Jaya", slug: "subang-jaya", cash: 490, cashless: 420 },
  { index: 29, code: "KJ29", name: "SS 15", slug: "ss-15", cash: 500, cashless: 430 },
  { index: 30, code: "KJ30", name: "SS 18", slug: "ss-18", cash: 510, cashless: 440 },
  { index: 31, code: "KJ31", name: "USJ 7", slug: "usj-7", cash: 530, cashless: 460 },
  { index: 32, code: "KJ32", name: "Taipan", slug: "taipan", cash: 540, cashless: 470 },
  { index: 33, code: "KJ33", name: "Wawasan", slug: "wawasan", cash: 560, cashless: 480 },
  { index: 34, code: "KJ34", name: "USJ 21", slug: "usj-21", cash: 570, cashless: 490 },
  { index: 35, code: "KJ35", name: "Alam Megah", slug: "alam-megah", cash: 590, cashless: 510 },
  { index: 36, code: "KJ36", name: "Subang Alam", slug: "subang-alam", cash: 610, cashless: 520 },
  { index: 37, code: "KJ37", name: "Putra Heights", slug: "putra-heights", cash: 610, cashless: 530 },
] as const;

export type LrtStation = (typeof lrtStations)[number];
export type LrtPay = "cash" | "cashless";

export const LRT_GOMBAK = { index: 1, code: "KJ1", name: "LRT Gombak" } as const;

export function lrtStation(slug: string | null): LrtStation | null {
  if (!slug) return null;
  return lrtStations.find((station) => station.slug === slug) ?? null;
}

export function lrtSen(station: LrtStation, pay: LrtPay): number {
  return station[pay];
}

/** Ringgit amount for the shared price display. Sen stay integers in the table. */
export function lrtRinggit(sen: number): number {
  return sen / 100;
}

/** Stops along Kelana Jaya from this station to KJ1. Context only, not a charge. */
export function lrtStopsToGombak(station: LrtStation): number {
  return station.index - LRT_GOMBAK.index;
}

export interface LrtLegQuote {
  pay: LrtPay;
  each: number;
  people: number;
  total: number;
  stops: number;
}

/** Adult single for the selected pay method. Reads `station[pay]` and no other column. */
export function lrtLegQuote(station: LrtStation, pay: LrtPay, people: number): LrtLegQuote | null {
  if (people <= 0) return null;
  const eachSen = station[pay];
  return {
    pay,
    each: lrtRinggit(eachSen),
    people,
    total: lrtRinggit(eachSen * people),
    stops: lrtStopsToGombak(station),
  };
}
