import { type ReactElement } from "react";
import { useColorScheme, View } from "nitro-ui-renderer";
import { useWindowDimensions } from "@hooks/use-window";
import { Skeleton } from "@ui/skeleton";
import {
  feedItemTypography,
  ROW_INSET,
  THUMB_GAP,
  THUMB_RADIUS,
  THUMB_SIZE,
} from "@features/articles/lib/layout";

/** A row: 16 above, the 88 thumbnail, and the 44 action row under it. */
export const ESTIMATED_ROW_SIZE = 150;
const ACTIONS_HEIGHT = 50;
const MIN_SKELETON_ROWS = 3;
const MAX_SKELETON_ROWS = 12;
const TITLE_LINE_WIDTHS = ["100%", "100%", "60%"] as const;

type ListSkeletonProps = {
  ListHeaderComponent?: ReactElement | null;
  tabBarOcclusionHeight: number;
  topContentInset: number;
};

/** Placeholder rows shown while the first page loads, shared by the React Native and native lists. */
export function ListSkeleton({
  ListHeaderComponent,
  tabBarOcclusionHeight,
  topContentInset,
}: ListSkeletonProps) {
  const { height } = useWindowDimensions();
  const dark = useColorScheme() === "dark";
  // Existing --border8% multiplied by the border/70 utility; paint alpha only.
  const separator = dark ? "rgba(255,255,255,0.056)" : "rgba(0,0,0,0.056)";

  const { titleLineHeightPx, metaFontSizePx } = feedItemTypography;
  const rowCount = height
    ? Math.max(
        MIN_SKELETON_ROWS,
        Math.min(MAX_SKELETON_ROWS, Math.ceil(height / ESTIMATED_ROW_SIZE) + 1),
      )
    : 6;

  return (
    <View layout={{ paddingBottom: tabBarOcclusionHeight, paddingTop: topContentInset }}>
      {ListHeaderComponent}
      <Skeleton.Repeat count={rowCount}>
        {(index) => (
          <View layout={{ position: "relative" }}>
            {index > 0 ? (
              <View
                layout={{
                  position: "absolute",
                  top: 0,
                  right: ROW_INSET,
                  left: ROW_INSET,
                  height: 1,
                }}
                style={{ background: separator }}
              />
            ) : null}

            <View
              layout={{
                flexDirection: "row",
                alignItems: "flex-start",
                gap: THUMB_GAP,
                paddingHorizontal: ROW_INSET,
                paddingTop: 16,
                paddingBottom: ACTIONS_HEIGHT,
              }}
            >
              <View layout={{ minWidth: 0, flex: 1, gap: 6 }}>
                <View layout={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  {/* A squircle like the favicon it stands in for. */}
                  <Skeleton height={16} radius={4} width={16} />
                  <Skeleton height={Math.max(13, metaFontSizePx)} radius={4} width={112} />
                </View>
                <Skeleton.Lines lineHeight={titleLineHeightPx} widths={TITLE_LINE_WIDTHS} />
              </View>
              <Skeleton height={THUMB_SIZE} radius={THUMB_RADIUS} width={THUMB_SIZE} />
            </View>
          </View>
        )}
      </Skeleton.Repeat>
    </View>
  );
}
