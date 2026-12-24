// Typography/layout mapping: https://nitro-ui.com/docs/components/text and /docs/layout.
import { memo } from "react";
import { View, useColorScheme } from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { Pressable } from "@ui/pressable";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { FONT_STYLES } from "@/theme/fonts";
import type { ArticleListItemDto } from "@pages/reader/schemas/article";
import {
  feedItemTypography,
  ROW_INSET,
  THUMB_GAP,
  THUMB_RADIUS,
  THUMB_SIZE,
} from "@features/articles/lib/layout";
import { formatArticleTimestamp } from "@features/articles/lib/timestamp";
import { getFeedSourceLabel } from "@features/articles/lib/source";
import type { ArticleRowAction } from "../hooks/use-actions";
import { Foot } from "./foot";
import { Meta } from "./meta";
import { Thumb } from "./thumb";

export type RowProps = {
  readonly item: ArticleListItemDto;
  /** Draw a separator above: the row follows another row, not a card. */
  readonly separated: boolean;
  /** A narrow screen: the list reads the window once, so no row subscribes to its size. */
  readonly compact: boolean;
  readonly onPress: (item: ArticleListItemDto) => void;
  readonly onPressIn: (item: ArticleListItemDto) => void;
  readonly onAction: (id: string, action: ArticleRowAction) => void;
};

/** Separators start at the text edge, which is the same x in every row and card. */
export function Separator({ visible }: { readonly visible: boolean }) {
  const dark = useColorScheme() === "dark";
  if (!visible) return null;
  return (
    <View
      layout={{ position: "absolute", top: 0, right: ROW_INSET, left: ROW_INSET, height: 1 }}
      style={{ background: dark ? "rgba(255,255,255,0.056)" : "rgba(0,0,0,0.056)" }}
    />
  );
}

/**
 * An article that has an image: the source and title on the left, a trailing thumbnail on the
 * right. The text starts at the same x as in a text row, so a list that mixes the two keeps one
 * reading edge. Every prop is stable between renders of the list, so a row renders only when its
 * article changes.
 */
export const Row = memo(function Row({
  item,
  separated,
  compact,
  onPress,
  onPressIn,
  onAction,
}: RowProps) {
  const theme = getMobileSurfaceTheme(useColorScheme());
  const { titleFontSizePx, titleLineHeightPx } = feedItemTypography;
  const sourceLabel = getFeedSourceLabel(item.link, item.feedTitle);
  const timestamp = formatArticleTimestamp(item.publishedAt);

  return (
    <View layout={{ position: "relative" }}>
      <Separator visible={separated} />
      <Pressable
        accessibilityLabel={`${item.title}. ${sourceLabel}, ${timestamp}`}
        accessibilityRole="button"
        layout={{
          flexDirection: "row",
          alignItems: "flex-start",
          gap: THUMB_GAP,
          paddingHorizontal: ROW_INSET,
          paddingTop: 16,
        }}
        onPress={() => onPress(item)}
        onPressIn={() => onPressIn(item)}
      >
        <View layout={{ minWidth: 0, flex: 1, gap: 6 }}>
          <Meta item={item} sourceLabel={sourceLabel} timestamp={timestamp} />
          <Text
            color={theme.foreground}
            numberOfLines={3}
            {...FONT_STYLES.screenTitle}
            fontSize={titleFontSizePx}
            lineHeight={titleLineHeightPx}
          >
            {item.title}
          </Text>
        </View>
        {item.imageUrl ? (
          <Thumb
            articleId={item.id}
            layout={{ width: THUMB_SIZE, height: THUMB_SIZE }}
            radius={THUMB_RADIUS}
            url={item.imageUrl}
          />
        ) : null}
      </Pressable>
      <Foot compact={compact} item={item} onAction={onAction} />
    </View>
  );
});
