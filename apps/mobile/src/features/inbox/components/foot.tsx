import { View } from "nitro-ui-renderer";
import { Badge } from "@ui/badge";
import type { ArticleListItemDto } from "@pages/reader/schemas/article";
import { continueReadingBadge } from "@features/articles/lib/continue";
import { ROW_INSET } from "@features/articles/lib/layout";
import type { ArticleRowAction } from "../hooks/use-actions";
import { ItemToolbar } from "./toolbar";

type FootProps = {
  readonly item: ArticleListItemDto;
  readonly compact: boolean;
  readonly onAction: (id: string, action: ArticleRowAction) => void;
};

/** What every row and card ends with: the continue-reading time on the left, the actions on the right. */
export function Foot({ item, compact, onAction }: FootProps) {
  const { accessibilityLabel, label } = continueReadingBadge(item);
  return (
    <View
      layout={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: ROW_INSET,
        paddingBottom: 6,
      }}
    >
      {label ? (
        <Badge
          accessibilityLabel={accessibilityLabel ?? label}
          size={compact ? "sm" : "lg"}
          variant="matcha"
        >
          {label}
        </Badge>
      ) : null}
      <View layout={{ marginLeft: "auto", flexShrink: 0 }}>
        <ItemToolbar item={item} onAction={onAction} />
      </View>
    </View>
  );
}
