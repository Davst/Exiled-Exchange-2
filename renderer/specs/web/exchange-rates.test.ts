import { computed, nextTick, ref } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { init } from "@/assets/data";
import { AppConfig } from "@/web/Config";
import type { PriceCheckWidget } from "@/web/overlay/widgets";
import { Host } from "@/web/background/IPC";
import { divineColumns, usePoeninja } from "@/web/background/Prices";
import { setupTests } from "@specs/vitest.setup";

const selectedId = ref("");
vi.mock("@/web/background/Leagues", () => ({
  useLeagues: () => ({
    selectedId,
    selected: computed(() => ({
      id: selectedId.value,
      isPopular: !!selectedId.value,
      realm: "pc-ggg",
    })),
  }),
}));

const proxy = vi.mocked(Host.proxy);
const overview = {
  core: {
    rates: { chaos: 20, exalted: 240 },
    primary: "divine",
    secondary: "exalted",
  },
  itemOverviews: [
    {
      type: "Currency",
      lines: ["Chaos Orb", "Orb of Chance"].map((name) => ({
        name,
        primaryValue: 1,
        detailsId: name.toLowerCase().replaceAll(" ", "-"),
        sparkline: {},
      })),
    },
  ],
};

beforeEach(async () => {
  setupTests();
  AppConfig<PriceCheckWidget>("price-check")!.coreCurrency = "exalted";
  await init("en");
  vi.useFakeTimers();
  proxy.mockClear().mockImplementation(async (url) => {
    const path = String(url);
    if (path.endsWith("item-drop.json")) return Response.json([]);
    if (path.endsWith("namespaceMap.json"))
      return Response.json({
        schemaVersion: 1,
        map: [{ ns: "ITEM", cx: true, url: "currency", type: "Currency" }],
      });
    if (path.endsWith("overviewData.json")) return Response.json(overview);
    if (path.endsWith("id=chaos-orb"))
      return Response.json({ pairs: [{ id: "exalted", rate: 11.5 }] });
    return new Response(null, { status: 503 });
  });
});

afterEach(() => {
  selectedId.value = "";
  vi.useRealTimers();
  proxy.mockReset();
});

it("shares the Divine refresh window and uses only available direct pairs", async () => {
  const prices = usePoeninja();
  selectedId.value = "Standard";
  await nextTick();
  prices.queuePricesFetch();
  prices.queuePricesFetch();
  await vi.advanceTimersByTimeAsync(0);
  expect(prices.divineRates.value).toEqual(overview.core.rates);
  expect(prices.exaltedRates.value).toMatchObject([
    { name: "Chaos Orb", rate: 11.5 },
  ]);
  expect(proxy).toHaveBeenCalledTimes(5);

  await vi.advanceTimersByTimeAsync(30 * 60_000);
  prices.queuePricesFetch();
  expect(proxy).toHaveBeenCalledTimes(5);
  await vi.advanceTimersByTimeAsync(60_000);
  prices.queuePricesFetch();
  await vi.advanceTimersByTimeAsync(0);
  expect(proxy).toHaveBeenCalledTimes(10);
});

it("discards direct quotes that arrive after leaving a league", async () => {
  const prices = usePoeninja();
  const respond = proxy.getMockImplementation()!;
  const pending = Promise.withResolvers<Response>();
  proxy.mockImplementation((url, options) =>
    String(url).endsWith("id=chaos-orb")
      ? pending.promise
      : respond(url, options),
  );
  selectedId.value = "Hardcore";
  await vi.advanceTimersByTimeAsync(0);
  expect(prices.divineRates.value).toEqual(overview.core.rates);
  selectedId.value = "";
  await vi.advanceTimersByTimeAsync(0);
  pending.resolve(Response.json({ pairs: [{ id: "exalted", rate: 99 }] }));
  await vi.advanceTimersByTimeAsync(0);
  expect(prices.divineRates.value).toEqual({});
  expect(prices.exaltedRates.value).toEqual([]);
});

it("filters Divine columns without changing the pricing currency", async () => {
  const prices = usePoeninja();
  selectedId.value = "Standard";
  await vi.advanceTimersByTimeAsync(0);
  const currencies = prices.availableCoreCurrencies.value;
  const rates = prices.divineRates.value;
  expect(divineColumns(currencies, rates, "chaos")).toMatchObject([
    { id: "chaos", rate: 20 },
  ]);
  expect(divineColumns(currencies, rates, "exalted")).toMatchObject([
    { id: "exalted", rate: 240 },
  ]);
  expect(divineColumns(currencies, rates).map((c) => c.id)).toEqual([
    "chaos",
    "exalted",
  ]);
  expect(divineColumns(currencies, { chaos: 0, exalted: 240 })).toMatchObject([
    { id: "exalted" },
  ]);
  expect(prices.xchgRate.value).toBe(240);
});
