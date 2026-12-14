import { View, useColorScheme } from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { FeedFavicon } from "@features/articles/components/favicon";
import { feedItemTypography } from "@features/articles/lib/layout";
import { FONT_STYLES } from "@/theme/fonts";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import type { ArticleListItemDto } from "@pages/reader/schemas/article";

type MetaProps = {
  readonly item: ArticleListItemDto;
  readonly sourceLabel: string;
  readonly timestamp: string;
};

/** The source line above a title: favicon, source, and how long ago it was published. */
export function Meta({ item, sourceLabel, timestamp }: MetaProps) {
  const theme = getMobileSurfaceTheme(useColorScheme());
  const { metaFontSizePx } = feedItemTypography;
  return (
    <View layout={{ minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 }}>
      <FeedFavicon
        faviconUrl={item.feedFaviconUrl}
        feedUrl={item.feedUrl ?? item.link}
        siteUrl={item.feedSiteUrl}
        size={16}
        title={item.feedTitle}
      />
      <Text
        layout={{ flexShrink: 1 }}
        color={theme.mutedForeground}
        numberOfLines={1}
        {...FONT_STYLES.meta}
        fontSize={metaFontSizePx}
      >
        {sourceLabel}
      </Text>
      <Text
        layout={{ flexShrink: 0 }}
        color={theme.mutedForeground}
        {...FONT_STYLES.meta}
        fontSize={metaFontSizePx}
      >
        {`·  ${timestamp}`}
      </Text>
    </View>
  );
}
