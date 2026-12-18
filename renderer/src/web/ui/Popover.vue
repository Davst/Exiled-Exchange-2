<template>
  <component :is="tagName" ref="target" v-bind="$attrs">
    <slot name="target" />
  </component>
  <div ref="content">
    <slot name="content" />
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  onMounted,
  onBeforeUnmount,
  ref,
  PropType,
} from "vue";
import tippy, { Instance, Placement } from "tippy.js";
import "tippy.js/dist/tippy.css";
import "tippy.js/themes/light.css";

export default defineComponent({
  name: "UiPopover",
  inheritAttrs: false,
  props: {
    theme: { type: String, default: "light" },
    trigger: {
      type: String,
      default: undefined,
    },
    boundary: {
      type: String,
      default: undefined,
    },
    placement: {
      type: String as PropType<Placement>,
      default: undefined,
    },
    arrow: {
      type: Boolean,
      default: true,
    },
    delay: {
      type: [Array, Number] as PropType<
        number | [number | null, number | null]
      >,
      default: 0,
    },
    tagName: {
      type: String,
      default: "span",
    },
  },
  setup(props) {
    const target = ref<HTMLElement>(null!);
    const content = ref<HTMLElement>(null!);
    let instance: Instance;

    onMounted(() => {
      instance = tippy(target.value, {
        content: content.value,
        interactive: true,
        theme: props.theme,
        trigger: props.trigger,
        placement: props.placement,
        arrow: props.arrow,
        delay: props.delay,
        maxWidth: "none",
        popperOptions: {
          modifiers: [
            ...(props.boundary
              ? [
                  {
                    name: "preventOverflow",
                    options: {
                      boundary: document.querySelector(props.boundary),
                    },
                  },
                ]
              : []),
          ],
        },
      });
    });

    onBeforeUnmount(() => {
      instance.destroy();
    });

    return {
      target,
      content,
    };
  },
});
</script>

<style lang="postcss">
.tippy-box[data-theme~="light"] {
  @apply rounded;
}

.tippy-box[data-theme~="dark"] {
  @apply rounded bg-gray-900 shadow-lg ring-1 ring-gray-700;

  > .tippy-arrow {
    @apply text-gray-900;
  }
}

.tippy-content {
  /* technically raised to outside context but doesn't break stuff */
  @apply p-1;
}
</style>
