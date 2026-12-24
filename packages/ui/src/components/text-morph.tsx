"use client";
import { classic } from "torph";
import { words } from "torph/plugins/words";
import { TextMorph as TorphTextMorph, type TextMorphProps } from "torph/react";

import { EASE_OUT_QUINT } from "../lib/motion";

// Web Animations cannot read `--ease-out-quint`; the shared constant in lib/motion mirrors it.
const TEXT_MORPH_EASE = `cubic-bezier(${EASE_OUT_QUINT.join(", ")})`;
const TEXT_MORPH_DURATION_MS = 240;

// Torph matches plugins by name and options, so one stable array keeps every morph on the same set.
const DEFAULT_PLUGINS = [classic()];

/** For long, wrapped text: a changed word swaps whole instead of morphing its letters. */
export const WHOLE_WORD_MORPH = [words()];

export type { TextMorphProps };

/**
 * Text that morphs in place when it changes: characters shared with the old text glide to their new
 * position and the rest fade, and numbers roll by place value. The first render never animates and
 * reduced motion swaps instantly. Children must be text; wrap a label, not a tree.
 */
export function TextMorph({
  duration = TEXT_MORPH_DURATION_MS,
  ease = TEXT_MORPH_EASE,
  plugins = DEFAULT_PLUGINS,
  ...props
}: TextMorphProps) {
  return <TorphTextMorph duration={duration} ease={ease} plugins={plugins} {...props} />;
}
