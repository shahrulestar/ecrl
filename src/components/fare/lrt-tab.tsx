"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, ArrowUp01Icon, Link01Icon, MinusSignIcon, PlusSignIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AnimatedFarePrice, StationSelect, usePromoPhase } from "@/components/fare/shared";
import { formatRm, pathBetween, type PromoPhase, type StationName } from "@/data/fares";
import {
  lrtLegQuote,
  lrtStations,
  lrtStopsToGombak,
  type LrtLegQuote,
  type LrtPay,
  type LrtStation,
} from "@/data/lrt-to-gombak";
import { fill } from "@/i18n/fill";
import { useI18n } from "@/i18n/provider";
import { partyRates, quoteLines, sen, type QuoteBreakdown } from "@/lib/fare-quote";
import { PARTY_MAX, type Party } from "@/lib/fare-search";
import { useEcrlLeg, useLrtState } from "@/lib/use-lrt-state";
import { cn } from "@/lib/utils";

function stationLabel(station: LrtStation) {
  return `${station.code} ${station.name}`;
}

function LrtStationSelect({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (slug: string) => void;
}) {
  const { m } = useI18n();
  const selected = value ? lrtStations.find((station) => station.slug === value) : null;
  const trigger = (
    <SelectTrigger id="from" aria-keyshortcuts="/" className="min-h-11 w-full text-sm" />
  );

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor="from">{m.lrt.from}</Label>
      <Select
        value={selected ? stationLabel(selected) : null}
        onValueChange={(next) => {
          if (typeof next !== "string") return;
          const match = lrtStations.find((station) => stationLabel(station) === next);
          if (match) onChange(match.slug);
        }}
      >
        <Tooltip>
          <TooltipTrigger render={trigger}>
            <SelectValue placeholder={m.shared.placeholder} />
          </TooltipTrigger>
          <TooltipContent className="max-md:hidden">
            {m.shell.shortcutSearch} <Kbd>/</Kbd>
          </TooltipContent>
        </Tooltip>
        <SelectContent
          side="bottom"
          align="start"
          alignItemWithTrigger={false}
          className="max-h-[min(18rem,var(--available-height))]"
        >
          {lrtStations.map((station) => (
            <SelectItem key={station.slug} value={stationLabel(station)} className="min-h-11">
              {stationLabel(station)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function PayChoice({ pay, onChange }: { pay: LrtPay; onChange: (next: LrtPay) => void }) {
  const { m } = useI18n();
  const options = ["cashless", "cash"] as const;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label>{m.lrt.payLabel}</Label>
      <div
        className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2"
        role="group"
        aria-label={m.lrt.payLabel}
      >
        {options.map((option) => {
          const selected = pay === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option)}
              className={cn(
                "flex min-h-11 flex-col items-start rounded-lg border px-3 py-3 text-left",
                selected ? "border-primary bg-primary/5" : "hover:bg-muted/40",
              )}
            >
              <span className="text-sm font-medium">{m.lrt[option]}</span>
              <span className="text-xs text-muted-foreground">{m.lrt[`${option}Hint`]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CopyLink() {
  const { m } = useI18n();
  const [copied, setCopied] = useState(false);

  function copy() {
    void navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  }

  return (
    <Button className="h-11 w-full gap-2" onClick={copy}>
      <HugeiconsIcon icon={copied ? Tick02Icon : Link01Icon} strokeWidth={2} />
      {copied ? m.trip.copied : m.trip.copy}
    </Button>
  );
}

function LockedField({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <p
        id={id}
        className="flex min-h-11 items-center truncate rounded-lg border bg-muted/40 px-3 text-sm font-medium"
      >
        {value}
      </p>
    </div>
  );
}

function Travellers({
  party,
  phase,
  isMalaysian,
  onChange,
}: {
  party: Party;
  phase: PromoPhase;
  isMalaysian: boolean;
  onChange: (key: (typeof partyRates)[number]["key"], next: number) => void;
}) {
  const { m } = useI18n();
  const promo = (phase === "before" || phase === "active") && isMalaysian;

  return (
    <div className="grid gap-3" role="group" aria-label={m.lrt.passengers}>
      {partyRates.map((rate) => {
        const value = party[rate.key];
        const label = m.party[rate.key].label;
        return (
          <div key={rate.key} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium">{label}</p>
              <p className="text-xs text-muted-foreground">
                {rate.key === "adults" && promo ? m.party.adults.launchHint : m.party[rate.key].hint}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                className="size-11"
                aria-label={fill(m.trip.oneLess, { label })}
                disabled={value <= 0}
                onClick={() => onChange(rate.key, value - 1)}
              >
                <HugeiconsIcon icon={MinusSignIcon} strokeWidth={2} />
              </Button>
              <span className="w-6 text-center text-base font-semibold tabular-nums">{value}</span>
              <Button
                variant="outline"
                size="icon"
                className="size-11"
                aria-label={fill(m.trip.oneMore, { label })}
                disabled={value >= PARTY_MAX}
                onClick={() => onChange(rate.key, value + 1)}
              >
                <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MalaysianSwitch({
  checked,
  detail,
  onChange,
}: {
  checked: boolean;
  detail: string;
  onChange: (next: boolean) => void;
}) {
  const { m } = useI18n();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center justify-between gap-3 rounded-lg border px-3 py-3 text-left"
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium">{m.trip.launchTitle}</span>
        <span className="block text-xs text-muted-foreground">{detail}</span>
      </span>
      <span
        className={cn(
          "inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors",
          checked ? "bg-primary" : "bg-input",
        )}
      >
        <span
          className={cn(
            "size-5 rounded-full bg-background shadow-sm transition-transform",
            checked && "translate-x-5",
          )}
        />
      </span>
    </button>
  );
}

function FareSteps({
  rows,
  totalLabel,
  totalAmount,
}: {
  rows: { key: string; label: string; amount: string; hint?: boolean }[];
  totalLabel: string;
  totalAmount: number;
}) {
  return (
    <div className="flex flex-col gap-2">
      {rows.map((row) => (
        <p
          key={row.key}
          className={cn(
            "flex items-baseline justify-between gap-3 text-sm",
            row.hint && "text-muted-foreground",
          )}
        >
          <span className="min-w-0 leading-snug">{row.label}</span>
          <span className="shrink-0 font-medium text-foreground tabular-nums">{row.amount}</span>
        </p>
      ))}
      <p
        className="mt-1 flex items-baseline justify-between gap-3 border-t pt-3 text-sm font-semibold"
        aria-live="polite"
      >
        <span>{totalLabel}</span>
        <AnimatedFarePrice amount={totalAmount} className="text-lg" />
      </p>
    </div>
  );
}

function NeedPassenger({
  route,
  onAddAdult,
  className,
}: {
  route: string;
  onAddAdult: () => void;
  className?: string;
}) {
  const { m } = useI18n();

  return (
    <Card className={cn("stage-swap", className)}>
      <CardContent className="flex flex-col gap-4">
        {route ? <p className="text-base font-medium text-pretty">{route}</p> : null}
        <p role="alert" className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} className="mt-0.5 size-4 shrink-0 text-destructive" />
          <span>
            <span className="font-medium text-foreground">{m.trip.passengersTitle}.</span> {m.trip.passengersDetail}
          </span>
        </p>
        <Button variant="outline" className="h-11 w-full" onClick={onAddAdult}>
          <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} data-icon="inline-start" />
          {m.trip.addAdult}
        </Button>
      </CardContent>
    </Card>
  );
}

function LrtFarePanel({
  fromLabel,
  stops,
  quote,
  people,
  onAddAdult,
}: {
  fromLabel: string | null;
  stops: number | null;
  quote: LrtLegQuote | null;
  people: number;
  onAddAdult: () => void;
}) {
  const { m } = useI18n();

  if (!fromLabel || stops == null) {
    return (
      <Card className="stage-swap">
        <CardHeader>
          <p className="text-xs font-medium tracking-wide text-[#c8102e] uppercase">{m.lrt.eyebrow}</p>
          <CardTitle>{m.lrt.emptyTitle}</CardTitle>
          <CardDescription>{m.lrt.emptyDetail}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const route = fill(m.lrt.route, { from: fromLabel });
  if (people === 0 || !quote) {
    return <NeedPassenger route={route} onAddAdult={onAddAdult} />;
  }

  const payName = m.lrt[quote.pay];

  return (
    <Card className="stage-swap">
      <CardHeader>
        <p className="text-xs font-medium tracking-wide text-[#c8102e] uppercase">{m.lrt.eyebrow}</p>
        <CardTitle className="text-pretty">{route}</CardTitle>
        <CardDescription>
          {fill(m.lrt.stops, {
            count: stops,
            unit: stops === 1 ? m.lrt.stopOne : m.lrt.stopMany,
          })}
          {" · "}
          {payName}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <FareSteps
          totalLabel={m.lrt.lrtTotal}
          totalAmount={quote.total}
          rows={[
            {
              key: "adult",
              label: fill(m.lrt.adultLine, { pay: payName }),
              amount: formatRm(quote.each),
            },
            {
              key: "people",
              label: fill(m.lrt.passengersLine, { count: quote.people }),
              amount: formatRm(quote.total),
            },
          ]}
        />
        <p className="text-xs leading-relaxed text-muted-foreground">{m.lrt.lrtNote}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{m.lrt.source}</p>
      </CardContent>
    </Card>
  );
}

function EcrlFarePanel({
  to,
  people,
  quote,
  onAddAdult,
}: {
  to: StationName;
  people: number;
  quote: QuoteBreakdown | null;
  onAddAdult: () => void;
}) {
  const { m } = useI18n();
  const route = fill(m.lrt.ecrlRoute, { to });
  const between = Math.max(0, pathBetween("Gombak", to).length - 2);

  if (people === 0) return <NeedPassenger route={route} onAddAdult={onAddAdult} />;

  if (!quote) {
    return (
      <Card className="stage-swap">
        <CardHeader>
          <p className="text-xs font-medium tracking-wide text-primary uppercase">{m.lrt.ecrlEyebrow}</p>
          <CardTitle className="text-pretty">{route}</CardTitle>
          <CardDescription>{m.lrt.ecrlMissing}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="stage-swap">
      <CardHeader>
        <p className="text-xs font-medium tracking-wide text-primary uppercase">{m.lrt.ecrlEyebrow}</p>
        <CardTitle className="text-pretty">{route}</CardTitle>
        <CardDescription>
          {between <= 0
            ? m.lrt.nextStop
            : fill(m.lrt.stops, {
                count: between,
                unit: between === 1 ? m.lrt.stopOne : m.lrt.stopMany,
              })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <FareSteps
          totalLabel={m.lrt.ecrlTotal}
          totalAmount={quote.total}
          rows={[
            {
              key: "starting",
              label: `${m.lrt.startingFare} · ${m.lrt.perAdult}`,
              amount: formatRm(quote.fare),
              hint: true,
            },
            ...quote.lines.map((line) => ({
              key: line.key,
              label: `${m.party[line.key].label} × ${line.count}${
                line.off > 0
                  ? ` · ${fill(m.trip.percentOff, { percent: Math.round(line.off * 100) })}`
                  : ""
              }`,
              amount: formatRm(line.amount),
            })),
            ...(quote.discounted
              ? [
                  {
                    key: "launch",
                    label: m.lrt.launchSaving,
                    amount: formatRm(quote.saving),
                    hint: true,
                  },
                ]
              : []),
          ]}
        />
      </CardContent>
    </Card>
  );
}

function BothPanel({
  fromLabel,
  to,
  lrtQuote,
  ecrlQuote,
  bothTotal,
}: {
  fromLabel: string;
  to: StationName;
  lrtQuote: LrtLegQuote;
  ecrlQuote: QuoteBreakdown;
  bothTotal: number;
}) {
  const { m } = useI18n();

  return (
    <Card size="sm" className="stage-swap">
      <CardHeader>
        <CardTitle>{m.lrt.both}</CardTitle>
        <CardDescription className="text-pretty">
          {fill(m.lrt.bothRoute, { from: fromLabel, to })}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FareSteps
          totalLabel={m.lrt.bothTotal}
          totalAmount={bothTotal}
          rows={[
            {
              key: "lrt",
              label: `${m.lrt.lrtTotal} · ${m.lrt[lrtQuote.pay]}`,
              amount: formatRm(lrtQuote.total),
            },
            {
              key: "ecrl",
              label: m.lrt.ecrlTotal,
              amount: formatRm(ecrlQuote.total),
            },
          ]}
        />
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{m.lrt.bothNote}</p>
      </CardContent>
    </Card>
  );
}

function FareStack({
  className,
  part,
  withCopy = false,
  fromLabel,
  stops,
  lrtQuote,
  to,
  people,
  ecrlQuote,
  bothTotal,
  onAddAdult,
}: {
  className?: string;
  part: "lrt" | "rest" | "all";
  withCopy?: boolean;
  fromLabel: string | null;
  stops: number | null;
  lrtQuote: LrtLegQuote | null;
  to: StationName;
  people: number;
  ecrlQuote: QuoteBreakdown | null;
  bothTotal: number | null;
  onAddAdult: () => void;
}) {
  const showLrt = part !== "rest";
  const showRest = part !== "lrt";

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {showLrt ? (
        <LrtFarePanel
          fromLabel={fromLabel}
          stops={stops}
          quote={lrtQuote}
          people={people}
          onAddAdult={onAddAdult}
        />
      ) : null}
      {showRest ? (
        <EcrlFarePanel to={to} people={people} quote={ecrlQuote} onAddAdult={onAddAdult} />
      ) : null}
      {showRest && bothTotal != null && lrtQuote && ecrlQuote && fromLabel ? (
        <BothPanel
          fromLabel={fromLabel}
          to={to}
          lrtQuote={lrtQuote}
          ecrlQuote={ecrlQuote}
          bothTotal={bothTotal}
        />
      ) : null}
      {showRest && withCopy ? <CopyLink /> : null}
    </div>
  );
}

export function LrtTab() {
  const { m } = useI18n();
  const { station, pay, setSlug, setPay } = useLrtState();
  const ecrl = useEcrlLeg();
  const phase = usePromoPhase();
  const people = ecrl.party.adults + ecrl.party.students + ecrl.party.half;
  const promoActive = phase === "before" || phase === "active";
  const lrtQuote = station ? lrtLegQuote(station, pay, people) : null;
  const fromLabel = station ? stationLabel(station) : null;
  const stops = station ? lrtStopsToGombak(station) : null;
  const ecrlQuote = quoteLines({
    from: "Gombak",
    to: ecrl.to,
    party: ecrl.party,
    isMalaysian: ecrl.my,
    promoActive,
  });
  const bothTotal = lrtQuote && ecrlQuote ? sen(lrtQuote.total + ecrlQuote.total) : null;
  const peekAmount = bothTotal ?? lrtQuote?.total ?? ecrlQuote?.total ?? null;
  const peekLabel =
    bothTotal != null ? m.lrt.both : lrtQuote ? m.lrt.eyebrow : ecrlQuote ? m.trip.eyebrow : m.trip.passengersTitle;

  function addAdult() {
    ecrl.setParty({ ...ecrl.party, adults: Math.max(1, ecrl.party.adults) });
  }

  const stackProps = {
    fromLabel,
    stops,
    lrtQuote,
    to: ecrl.to,
    people,
    ecrlQuote,
    bothTotal,
    onAddAdult: addAdult,
  };

  return (
    <>
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold">{m.lrt.lrtHeading}</h2>
              <CardDescription>{m.lrt.lrtHelper}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid gap-3 md:grid-cols-2 md:items-end">
                <LrtStationSelect value={station?.slug ?? null} onChange={(slug) => void setSlug(slug)} />
                <LockedField id="lrt-to" label={m.lrt.to} value={m.lrt.toValue} />
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{m.lrt.toNote}</p>
              <PayChoice pay={pay} onChange={(next) => void setPay(next)} />
            </CardContent>
          </Card>
          <FareStack {...stackProps} part="lrt" className="hidden md:flex lg:hidden" />
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold">{m.lrt.ecrlHeading}</h2>
              <CardDescription>{m.lrt.ecrlHelper}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid gap-3 md:grid-cols-2 md:items-end">
                <LockedField id="ecrl-from" label={m.lrt.ecrlFrom} value={m.lrt.ecrlFromValue} />
                <StationSelect
                  id="ecrl-to"
                  label={m.lrt.ecrlTo}
                  value={ecrl.to}
                  omit={["Gombak"]}
                  onChange={ecrl.setTo}
                />
              </div>
              {phase === "before" || phase === "active" ? (
                <MalaysianSwitch
                  checked={ecrl.my}
                  detail={
                    phase === "before"
                      ? fill(m.trip.launchBefore, { start: m.promo.start })
                      : m.trip.launchActive
                  }
                  onChange={ecrl.setMy}
                />
              ) : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold">{m.lrt.travellersHeading}</h2>
              <CardDescription>{m.lrt.travellersNote}</CardDescription>
            </CardHeader>
            <CardContent>
              <Travellers
                party={ecrl.party}
                phase={phase}
                isMalaysian={ecrl.my}
                onChange={(key, next) => ecrl.setParty({ ...ecrl.party, [key]: next })}
              />
            </CardContent>
          </Card>
          <FareStack {...stackProps} part="rest" withCopy className="hidden md:flex lg:hidden" />
        </div>
        <FareStack
          {...stackProps}
          part="all"
          withCopy
          className="hidden lg:sticky lg:top-[calc(1.5rem+env(safe-area-inset-top,0px))] lg:flex"
        />
      </div>
      <Drawer showSwipeHandle>
        <DrawerTrigger
          data-lrt-peek
          className="peek-enter fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 rounded-t-2xl border-t bg-background px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] text-left shadow-[0_-8px_24px_rgb(0_0_0/0.10)] md:hidden"
          aria-label={peekLabel}
        >
          {peekAmount != null ? (
            <AnimatedFarePrice
              amount={peekAmount}
              className="text-4xl leading-none font-semibold tracking-tighter"
            />
          ) : (
            <span className="text-base font-medium">{m.trip.passengersTitle}</span>
          )}
          <span className="flex min-w-0 flex-col items-end gap-0.5 text-right">
            <span className="text-xs text-muted-foreground">{peekLabel}</span>
            <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary">
              {m.trip.viewBreakdown}
              <HugeiconsIcon icon={ArrowUp01Icon} strokeWidth={2} className="size-3.5" />
            </span>
          </span>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{m.trip.breakdownTitle}</DrawerTitle>
          </DrawerHeader>
          <div className="scroll-fade min-h-0 max-h-[70dvh] flex-1 overflow-y-auto px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
            <FareStack {...stackProps} part="all" withCopy />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
