import { memo, useRef } from "react";
import { Platform } from "nitro-ui-core";
import {
  View,
  useColorScheme,
  type LinearGradientBackground,
  type ViewRef,
} from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { Pressable } from "@ui/pressable";
import { RemoteImage } from "@ui/image";
import { ProgressiveBlur } from "@ui/glass/progressive";
import { useReducedMotion } from "@hooks/use-motion";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { FONT_STYLES } from "@/theme/fonts";
import { FeedFavicon } from "@features/articles/components/favicon";
import {
  CARD_ASPECT_RATIO,
  CARD_BAND_HEIGHT,
  CARD_PADDING,
  CARD_RADIUS,
  feedItemTypography,
  ROW_INSET,
} from "@features/articles/lib/layout";
import { continueReadingBadge } from "@features/articles/lib/continue";
import { formatArticleTimestamp } from "@features/articles/lib/timestamp";
import { getFeedSourceLabel } from "@features/articles/lib/source";
import type { RowProps } from "./row";
import { ItemToolbar } from "./toolbar";

type CardProps = Pick<RowProps, "item" | "onPress" | "onPressIn" | "onAction">;

/** How far a card shrinks under a finger: enough to feel, not enough to look like it moved. */
const PRESS_SCALE = 0.97;
/** Space above and below a card. With a row's own padding, the gaps on both sides come out even. */
const CARD_SPACING = 12;
/** Room the band leaves on its right for the toolbar's two 44 pt buttons. */
const TOOLBAR_WIDTH = 88;
const FAVICON_SIZE = 28;

/**
 * Darkens the lower part of the image so white text keeps its contrast on any photo, and on the
 * plain fill shown while the image loads or when it fails.
 */
const SCRIM: LinearGradientBackground = {
  type: "linear-gradient",
  colors: ["rgba(0,0,0,0)", "rgba(0,0,0,0)", "rgba(0,0,0,0.38)", "rgba(0,0,0,0.72)"],
  locations: [0, 0.32, 0.62, 1],
};
/** Light mode lifts the card off the page; dark mode relies on the edge line instead. */
const LIGHT_SHADOW = [
  { offsetX: 0, offsetY: 1, blurRadius: 2, color: "rgba(0,0,0,0.06)" },
  { offsetX: 0, offsetY: 10, blurRadius: 28, color: "rgba(0,0,0,0.12)" },
];
const FILL = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const;

/**
 * A feature card in the style of an App Store story: the image fills the card, the title and
 * summary sit on its lower half, and a band along the bottom names the source and holds the
 * actions. The card edge lines up with the text edge of the rows around it, so the list keeps one
 * left margin. It shrinks slightly while pressed and springs back on release.
 */
export const Card = memo(function Card({ item, onPress, onPressIn, onAction }: CardProps) {
  const scheme = useColorScheme();
  const dark = scheme === "dark";
  const theme = getMobileSurfaceTheme(scheme);
  const reducedMotion = useReducedMotion();
  const body = useRef<ViewRef | null>(null);
  const { cardTitleFontSizePx, cardTitleLineHeightPx, summaryFontSizePx, summaryLineHeightPx } =
    feedItemTypography;
  const sourceLabel = getFeedSourceLabel(item.link, item.feedTitle);
  const timestamp = formatArticleTimestamp(item.publishedAt);
  const badge = continueReadingBadge(item);
  const detail = badge.label ? `${timestamp} · ${badge.label}` : timestamp;
  const spoken = [item.title, `${sourceLabel}, ${timestamp}`, badge.accessibilityLabel]
    .filter(Boolean)
    .join(". ");

  // Pressing settles without overshoot. Each change starts from where the card is on screen, so a
  // quick tap or a press cancelled by scrolling reverses smoothly.
  const settle = (scale: number) => {
    const view = body.current;
    if (!view || reducedMotion) return;
    view.animateSpring(0.3, 1, () => view.setScale(scale, scale, 1));
  };

  return (
    <View layout={{ paddingHorizontal: ROW_INSET, paddingVertical: CARD_SPACING }}>
      <View
        ref={body}
        layout={{ width: "100%", aspectRatio: CARD_ASPECT_RATIO }}
        style={{
          cornerCurve: "continuous",
          cornerRadius: CARD_RADIUS,
          background: theme.secondary,
          boxShadow: dark ? undefined : LIGHT_SHADOW,
        }}
      >
        <View
          layout={{ ...FILL, overflow: "hidden" }}
          style={{ cornerCurve: "continuous", cornerRadius: CARD_RADIUS }}
        >
          <Pressable
            accessibilityLabel={spoken}
            accessibilityRole="button"
            layout={{ flex: 1 }}
            onPress={() => onPress(item)}
            onPressIn={() => {
              settle(PRESS_SCALE);
              onPressIn(item);
            }}
            onPressOut={() => settle(1)}
          >
            {item.imageUrl ? (
              <RemoteImage
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                layout={FILL}
                recyclingKey={item.id}
                resizeMode="cover"
                transition={150}
                url={item.imageUrl}
              />
            ) : null}
            {/* UIKit blurs whatever is behind it; Android needs a recorded target, so it keeps the scrim alone. */}
            {Platform.OS === "ios" ? (
              <ProgressiveBlur
                direction="bottom"
                intensity={40}
                tint="dark"
                layout={{ position: "absolute", right: 0, bottom: 0, left: 0, height: "55%" }}
              />
            ) : null}
            <View isUserInteractionEnabled={false} layout={FILL} style={{ background: SCRIM }} />
            <View
              layout={{
                flex: 1,
                justifyContent: "flex-end",
                gap: 6,
                paddingHorizontal: CARD_PADDING,
                paddingBottom: CARD_BAND_HEIGHT + 14,
              }}
            >
              <Text
                color="#ffffff"
                numberOfLines={3}
                {...FONT_STYLES.largeTitle}
                fontSize={cardTitleFontSizePx}
                lineHeight={cardTitleLineHeightPx}
              >
                {item.title}
              </Text>
              {item.summary ? (
                <Text
                  color="rgba(255,255,255,0.82)"
                  numberOfLines={2}
                  {...FONT_STYLES.body}
                  fontSize={summaryFontSizePx}
                  lineHeight={summaryLineHeightPx}
                >
                  {item.summary}
                </Text>
              ) : null}
            </View>
            <View
              layout={{
                position: "absolute",
                right: 0,
                bottom: 0,
                left: 0,
                height: CARD_BAND_HEIGHT,
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                paddingLeft: CARD_PADDING,
                paddingRight: CARD_PADDING + TOOLBAR_WIDTH,
              }}
            >
              <View
                layout={{
                  position: "absolute",
                  top: 0,
                  right: CARD_PADDING,
                  left: CARD_PADDING,
                  height: 1,
                }}
                style={{ background: "rgba(255,255,255,0.16)" }}
              />
              <FeedFavicon
                faviconUrl={item.feedFaviconUrl}
                feedUrl={item.feedUrl ?? item.link}
                siteUrl={item.feedSiteUrl}
                size={FAVICON_SIZE}
                title={item.feedTitle}
              />
              <View layout={{ minWidth: 0, flex: 1 }}>
                <Text
                  color="#ffffff"
                  numberOfLines={1}
                  {...FONT_STYLES.sectionTitle}
                  fontSize={15}
                  lineHeight={20}
                >
                  {sourceLabel}
                </Text>
                <Text
                  color="rgba(255,255,255,0.72)"
                  numberOfLines={1}
                  {...FONT_STYLES.meta}
                  fontSize={13}
                  lineHeight={18}
                >
                  {detail}
                </Text>
              </View>
            </View>
          </Pressable>
          {/* A sibling of the card's pressable, not a child, so an action never also opens the article. */}
          <View
            layout={{
              position: "absolute",
              right: CARD_PADDING - 10,
              bottom: (CARD_BAND_HEIGHT - 44) / 2,
            }}
          >
            <ItemToolbar item={item} onAction={onAction} tone="media" />
          </View>
        </View>
        {/* The 1 px edge gives the image depth on both themes. */}
        <View
          isUserInteractionEnabled={false}
          layout={{ ...FILL, borderWidth: 1 }}
          style={{
            cornerCurve: "continuous",
            cornerRadius: CARD_RADIUS,
            borderColor: dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)",
          }}
        />
      </View>
    </View>
  );
});
