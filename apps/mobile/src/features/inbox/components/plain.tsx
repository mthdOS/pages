import { memo } from "react";
import { View, useColorScheme } from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { Pressable } from "@ui/pressable";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { FONT_STYLES } from "@/theme/fonts";
import { feedItemTypography, ROW_INSET } from "@features/articles/lib/layout";
import { formatArticleTimestamp } from "@features/articles/lib/timestamp";
import { getFeedSourceLabel } from "@features/articles/lib/source";
import { Foot } from "./foot";
import { Meta } from "./meta";
import { Separator, type RowProps } from "./row";

/**
 * An article with no image, set as text on purpose: a larger title and a longer summary take the
 * place an image would, so the row reads as typographic rather than as one with a hole in it.
 */
export const Plain = memo(function Plain({
  item,
  separated,
  compact,
  onPress,
  onPressIn,
  onAction,
}: RowProps) {
  const theme = getMobileSurfaceTheme(useColorScheme());
  const { plainTitleFontSizePx, plainTitleLineHeightPx, summaryFontSizePx, summaryLineHeightPx } =
    feedItemTypography;
  const sourceLabel = getFeedSourceLabel(item.link, item.feedTitle);
  const timestamp = formatArticleTimestamp(item.publishedAt);

  return (
    <View layout={{ position: "relative" }}>
      <Separator visible={separated} />
      <Pressable
        accessibilityLabel={`${item.title}. ${sourceLabel}, ${timestamp}`}
        accessibilityRole="button"
        layout={{ gap: 8, paddingHorizontal: ROW_INSET, paddingTop: 18 }}
        onPress={() => onPress(item)}
        onPressIn={() => onPressIn(item)}
      >
        <Meta item={item} sourceLabel={sourceLabel} timestamp={timestamp} />
        <Text
          color={theme.foreground}
          numberOfLines={3}
          {...FONT_STYLES.screenTitle}
          fontSize={plainTitleFontSizePx}
          lineHeight={plainTitleLineHeightPx}
        >
          {item.title}
        </Text>
        {item.summary ? (
          <Text
            color={theme.mutedForeground}
            numberOfLines={3}
            {...FONT_STYLES.body}
            fontSize={summaryFontSizePx}
            lineHeight={summaryLineHeightPx}
          >
            {item.summary}
          </Text>
        ) : null}
      </Pressable>
      <Foot compact={compact} item={item} onAction={onAction} />
    </View>
  );
});
