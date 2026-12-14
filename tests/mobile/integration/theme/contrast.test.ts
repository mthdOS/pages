import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import { mobileColors } from "../../../../apps/mobile/src/theme/colors";
import { mobileSurfaceThemes } from "../../../../apps/mobile/src/theme/surfaces";
import { pagesNativeBrand } from "../../../../packages/ui/src/native/theme";

// Value: protects=text and icons stay legible on the app's own surfaces in both colour schemes;
//   fails_when=a palette change drops text below 4.5:1, an icon tint below 3:1, or puts a light label on the matcha buttons;
//   why_new=the matcha buttons carried the page background as their label (1.6:1 in light mode) and muted text sat at 3.7:1;
//   no_claim=green does not cover native materials (blur, glass), which iOS and Android tint themselves.

function channel(value: number) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => channel(Number.parseInt(hex.slice(i, i + 2), 16)));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(foreground: string, background: string) {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light! + 0.05) / (dark! + 0.05);
}

const AA_TEXT = 4.5;
const AA_GRAPHIC = 3;
const NATIVE = join(import.meta.dir, "../../../../apps/mobile/modules/platform");

describe.each(Object.entries(mobileSurfaceThemes))("%s theme contrast", (_scheme, theme) => {
  test("body text reads at AAA on the page and cards", () => {
    expect(contrast(theme.foreground, theme.background)).toBeGreaterThanOrEqual(7);
    expect(contrast(theme.foreground, theme.card)).toBeGreaterThanOrEqual(7);
    expect(contrast(theme.primaryForeground, theme.primary)).toBeGreaterThanOrEqual(7);
  });

  test("muted text reads at AA on the page and cards", () => {
    expect(contrast(theme.mutedForeground, theme.background)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(theme.mutedForeground, theme.card)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  test("status and accent text read at AA on the page", () => {
    for (const color of [
      theme.destructiveForeground,
      theme.infoForeground,
      theme.successForeground,
      theme.warningForeground,
      theme.mizuForeground,
      theme.matchaText,
    ]) {
      expect(contrast(color, theme.background)).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  test("the label on a matcha surface reads at AAA", () => {
    expect(contrast(theme.matchaForeground, theme.matcha)).toBeGreaterThanOrEqual(7);
  });

  test("muted icons stay visible against the page", () => {
    expect(contrast(mobileColors.mutedIcon, theme.background)).toBeGreaterThanOrEqual(AA_GRAPHIC);
  });
});

describe("matcha button labels", () => {
  test("the shared on-colour is the one the native screens use", () => {
    expect(pagesNativeBrand.matcha.onColor).toBe(mobileSurfaceThemes.light.matchaForeground);
    expect(
      contrast(pagesNativeBrand.matcha.onColor, pagesNativeBrand.matcha.color),
    ).toBeGreaterThan(9);
    const swift = readFileSync(join(NATIVE, "ios/auth/AuthNativeContent.swift"), "utf8");
    const kotlin = readFileSync(
      join(
        NATIVE,
        "android/src/main/java/com/margelo/nitro/app/pagesplatform/AuthComposeContent.kt",
      ),
      "utf8",
    );
    expect(swift).toContain("Color(red: 0x17 / 255, green: 0x24 / 255, blue: 0x0C / 255)");
    expect(kotlin).toContain("Color(0xFF17240C)");
  });

  test("no matcha button takes the page background as its label", () => {
    const swift = readFileSync(join(NATIVE, "ios/auth/AuthNativeContent.swift"), "utf8");
    expect(swift).not.toMatch(/foregroundStyle\(s\.background\)/);
    expect(swift).not.toMatch(/tint\(s\.background\)/);
  });
});
