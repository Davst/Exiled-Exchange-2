<template>
  <ui-popover
    v-if="columns.length"
    class="group shrink-0"
    trigger="click"
    theme="dark"
    boundary="#price-window"
  >
    <template #target>
      <button
        class="flex items-center gap-1 group-aria-expanded:text-gray-200"
        :title="rateTitle"
      >
        <i class="fas fa-exchange-alt text-gray-600" />
        <template v-for="(currency, index) in columns" :key="currency.id">
          <img
            v-if="showIcons"
            class="ml-1 h-5"
            :src="currency.icon"
            :alt="currency.text"
          />
          <span v-else-if="index" class="mx-1 h-3 border-l border-gray-700" />
          {{ format(currency.rate) }}
        </template>
      </button>
    </template>
    <template #content>
      <div class="text-sm tabular-nums text-gray-200">
        <table
          class="table-stripped w-full min-w-60 bg-gray-800 text-right text-gray-200"
        >
          <thead>
            <tr>
              <th scope="col" class="trade-table-heading text-left">
                <div class="px-2">{{ shortName(divine) }}</div>
              </th>
              <th
                v-for="currency in columns"
                :key="currency.id"
                scope="col"
                class="trade-table-heading text-right"
              >
                <div class="px-2">{{ shortName(currency.text) }}</div>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="i in 10" :key="i" class="hover:!bg-gray-700">
              <th scope="row" class="px-2 text-left font-normal">
                {{ i / 10 }}
              </th>
              <td v-for="currency in columns" :key="currency.id" class="px-2">
                {{ format((currency.rate * i) / 10) }}
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="exaltedRates.length" class="mt-1 flex gap-1">
          <div
            v-for="pair in exaltedRates"
            :key="pair.name"
            :title="`1 ${pair.name} → ${format(pair.rate)} ${exalted}`"
            class="flex flex-1 items-center justify-center gap-1 rounded bg-gray-800 py-1"
          >
            <img class="h-5" :src="pair.icon" :alt="pair.name" />
            <i class="fas fa-exchange-alt text-gray-600" />
            <img class="h-5" src="/images/exa.png" :alt="exalted" />
            {{ format(pair.rate) }}
          </div>
        </div>
      </div>
    </template>
  </ui-popover>
  <i v-else-if="initialLoading()" class="fas fa-dna fa-spin px-2" />
  <div v-else class="w-8" />
</template>

<script setup lang="ts">
import { computed } from "vue";
import { ITEM_BY_REF } from "@/assets/data";
import { usePoeninja } from "@/web/background/Prices";
import type { PriceCheckWidget } from "@/web/overlay/interfaces";
import UiPopover from "@/web/ui/Popover.vue";

const props = defineProps<{
  currency?: PriceCheckWidget["coreCurrency"];
  showIcons?: boolean;
}>();

const { divineRates, exaltedRates, availableCoreCurrencies, initialLoading } =
  usePoeninja();
const { format } = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 1,
});
const divine = computed(() => ITEM_BY_REF("ITEM", "Divine Orb")?.[0].name);
const exalted = computed(() => ITEM_BY_REF("ITEM", "Exalted Orb")?.[0].name);
const shortName = (name?: string) => name?.replace(/ Orb$/, "");
const columns = computed(() =>
  availableCoreCurrencies.value
    .filter(({ id }) => !props.currency || id === props.currency)
    .map((currency) => ({ ...currency, rate: divineRates.value[currency.id] }))
    .filter(({ rate }) => Number.isFinite(rate) && rate > 0)
    .reverse(),
);
const rateTitle = computed(
  () =>
    `${divine.value} → ${columns.value.map((currency) => currency.text).join(" / ")}`,
);
</script>
