import { recommendStarterBundles } from "@pages/ingest/ingestion/starter-bundles";
import type { OnboardingBundle } from "./schema";

/**
 * The bundles to show: the server's list (generated from the catalog and ranked by the encoder)
 * when it sent one, otherwise the curated interest mapping.
 */
export function resolveBundles(
  interests: readonly string[],
  recommendedBundles?: readonly OnboardingBundle[],
): readonly OnboardingBundle[] {
  return recommendedBundles && recommendedBundles.length > 0
    ? recommendedBundles
    : recommendStarterBundles(interests);
}
