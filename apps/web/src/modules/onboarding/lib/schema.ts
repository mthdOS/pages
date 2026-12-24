import { starterBundles } from "@pages/ingest/ingestion/starter-bundles";
import { translationLanguages } from "@pages/reader/schemas/translation";
import { z } from "zod";

export const onboardingSteps = ["username", "categories", "language", "bundleIds"] as const;
export const onboardingStepSchema = z.enum(onboardingSteps);
export type OnboardingStep = z.infer<typeof onboardingStepSchema>;
export const requiredInterests = 3;

export const bundleSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  interests: z.array(z.string()),
  feeds: z.array(z.object({ title: z.string(), url: z.string(), siteUrl: z.string() })),
});
// Readonly so the curated catalog (readonly tuples) and parsed API bundles are both assignable.
export type OnboardingBundle = {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly interests: readonly string[];
  readonly feeds: readonly {
    readonly title: string;
    readonly url: string;
    readonly siteUrl: string;
  }[];
};

const draftSchema = z.object({
  username: z.string().optional(),
  categories: z.array(z.string()).optional(),
  language: z.string().optional(),
  bundleIds: z.array(z.string()).optional(),
});
export type OnboardingDraft = z.infer<typeof draftSchema>;

export const onboardingStatusSchema = z.object({ status: z.enum(["pending", "complete"]) });
export const onboardingStateSchema = onboardingStatusSchema.extend({
  draft: draftSchema,
  nextField: onboardingStepSchema.nullable(),
  // Bundles for the chosen interests, best first: generated from the catalog or curated.
  // Absent from older API responses.
  recommendedBundles: z.array(bundleSchema).default([]),
});
export const onboardingDetailsSchema = onboardingStateSchema.extend({
  options: z.object({ categories: z.array(z.string()) }),
});
export type OnboardingState = z.infer<typeof onboardingStateSchema>;
export type OnboardingLanguageOption = { code: string; name: string };
export type OnboardingDetails = z.infer<typeof onboardingDetailsSchema> & {
  languages: OnboardingLanguageOption[];
};

export const usernameSchema = z
  .string()
  .trim()
  .regex(/^@?[a-zA-Z0-9_]{3,30}$/, "Use 3–30 letters, digits or underscores.")
  .transform((value) => value.replace(/^@/, "").toLowerCase());

// Curated ids, or `gen-<interest>` ids the API generated from the catalog.
const curatedBundleIds = new Set<string>(starterBundles.map((bundle) => bundle.id));
const bundleIds = z
  .array(
    z
      .string()
      .refine(
        (id) => curatedBundleIds.has(id) || /^gen-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id),
        "Choose an option from the list.",
      ),
  )
  .refine((values) => new Set(values).size === values.length, "Choose each option once.");

function selection<T extends string>(options: readonly T[]) {
  return z
    .array(z.enum(options, "Choose an option from the list."))
    .refine((values) => new Set(values).size === values.length, "Choose each option once.");
}

export function onboardingFields(categories: string[]) {
  return {
    username: usernameSchema,
    categories: selection(categories).length(requiredInterests, "Select 3 interests to continue."),
    language: z.enum(translationLanguages, "Choose a language."),
    bundleIds: bundleIds.min(1, "Choose at least one starter bundle."),
  };
}

export const onboardingStepInput = z.object({
  step: onboardingStepSchema,
  value: z.union([z.string(), z.array(z.string())]),
});

export function resolveOnboardingStep(
  nextField: OnboardingStep | null,
  requested?: OnboardingStep,
) {
  const lastReachable = nextField ? onboardingSteps.indexOf(nextField) : onboardingSteps.length - 1;
  return requested ? Math.min(onboardingSteps.indexOf(requested), lastReachable) : lastReachable;
}
