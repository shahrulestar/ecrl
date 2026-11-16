"use client";

import { useEffect } from "react";
import { createParser, parseAsString, useQueryState } from "nuqs";
import type { StationName } from "@/data/fares";
import { lrtStation, type LrtPay } from "@/data/lrt-to-gombak";
import type { FareState } from "@/lib/fare-code";
import { DEFAULT_FARE_STATE, FARE_QUERY_KEY, parseAsFareCode, type Party } from "@/lib/fare-search";

const ECRL_FROM = "Gombak" as const;
const ECRL_TO: StationName = DEFAULT_FARE_STATE.to ?? "Kota Bharu";

function legTo(to: StationName | null): StationName {
  return to && to !== ECRL_FROM ? to : ECRL_TO;
}

/** ECRL leg on the LRT page. Starts at ECRL Gombak, ends at the last station, with one adult. */
export function useEcrlLeg() {
  const [code, setCode] = useQueryState(
    FARE_QUERY_KEY,
    parseAsFareCode.withDefault(DEFAULT_FARE_STATE).withOptions({ clearOnDefault: true }),
  );
  const party = code.party;
  const my = code.my;
  const to = legTo(code.to);

  useEffect(() => {
    if (code.from === ECRL_FROM && code.to && code.to !== ECRL_FROM) return;
    void setCode({ ...code, from: ECRL_FROM, to: legTo(code.to) });
  }, [code, setCode]);

  function write(next: { to: StationName; party: Party; my: boolean }) {
    const state: FareState = { from: ECRL_FROM, to: next.to, party: next.party, my: next.my };
    void setCode(state);
  }

  return {
    to,
    party,
    my,
    setTo: (next: StationName) => write({ to: next, party, my }),
    setParty: (next: Party) => write({ to, party: next, my }),
    setMy: (next: boolean) => write({ to, party, my: next }),
  };
}

const parseAsPay = createParser<LrtPay>({
  parse: (value) => (value === "cash" || value === "cashless" ? value : null),
  serialize: (value) => value,
});

const DEFAULT_LRT_SLUG = "kl-sentral";

/** Kelana Jaya origin and pay type. Separate from the ECRL `q` code. */
export function useLrtState() {
  const [slug, setSlug] = useQueryState(
    "kj",
    parseAsString.withDefault(DEFAULT_LRT_SLUG).withOptions({ clearOnDefault: true }),
  );
  const [pay, setPay] = useQueryState(
    "pay",
    parseAsPay.withDefault("cashless").withOptions({ clearOnDefault: true }),
  );
  const station = lrtStation(slug);

  useEffect(() => {
    if (slug && !station) void setSlug(null);
  }, [slug, station, setSlug]);

  return { station, pay, setSlug, setPay };
}
