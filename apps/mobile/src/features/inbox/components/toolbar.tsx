import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { Platform } from "nitro-ui-core";
import { View, useColorScheme, type ViewRef } from "nitro-ui-renderer";
import { Pressable } from "@ui/pressable";
import { nativePlatform } from "@lib/platform";
import { BookmarkIcon, MoreIcon } from "@/components/icons";
import type { ArticleListItemDto } from "@pages/reader/schemas/article";
import { pagesNativeBrand } from "@pages/ui/native/theme";
import { mobileColors } from "@/theme/colors";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import type { ArticleRowAction } from "../hooks/use-actions";
import { ACTION_ICON_SIZE } from "@features/articles/lib/layout";
const MORE_ACTIONS = [
  { id: "share", title: "Share", icon: "square.and.arrow.up" },
  { id: "source", title: "Open source", icon: "arrow.up.right" },
  { id: "hide", title: "Not interested", destructive: true, icon: "eye.slash" },
  { id: "report", title: "Report broken article", icon: "exclamationmark.bubble" },
];
const MENU_TARGETS: Record<string, ArticleRowAction> = {
  share: "share",
  source: "openSource",
  hide: "hide",
  report: "report",
};
/** Where the toolbar sits: on the list's surface, or over an image inside a feature card. */
export type ToolbarTone = "surface" | "media";
/** White icons over an image; a saved article shows a filled bookmark, so its state never relies on color. */
const MEDIA_ICON = "rgba(255,255,255,0.92)";
const MEDIA_PRESSED = "rgba(255,255,255,0.2)";
type ToolbarProps = {
  readonly item: ArticleListItemDto;
  readonly tone?: ToolbarTone;
  /** The list's shared handler: it reports the row's id and the action, so a row holds no mutation. */
  readonly onAction: (id: string, action: ArticleRowAction) => void;
};
export const ItemToolbar = memo(function ItemToolbar({
  item,
  tone = "surface",
  onAction,
}: ToolbarProps) {
  const more = useRef<ViewRef | null>(null);
  const menu = useRef<ReturnType<typeof nativePlatform.showMenu> | undefined>(undefined);
  const surfacePressed = getMobileSurfaceTheme(useColorScheme()).secondary;
  const media = tone === "media";
  const pressedBackground = media ? MEDIA_PRESSED : surfacePressed;
  useEffect(() => () => menu.current?.remove(), []);
  const select = (id: string | undefined) => {
    const action = id === undefined ? undefined : MENU_TARGETS[id];
    if (action) onAction(item.id, action);
  };
  const showMoreActions = () => {
    if (Platform.OS === "ios") {
      if (!more.current) return;
      menu.current?.remove();
      menu.current = nativePlatform.showMenu(more.current, MORE_ACTIONS, select);
    } else
      void nativePlatform
        .choose("Article actions", "", [...MORE_ACTIONS, { id: "cancel", title: "Cancel" }])
        .then(select);
  };
  const inactiveColor = media ? MEDIA_ICON : mobileColors.mutedIcon;
  const savedColor = media ? MEDIA_ICON : pagesNativeBrand.mizu.color;
  return (
    <Pressable
      accessible={false}
      accessibilityRole="toolbar"
      layout={{ flexDirection: "row", alignItems: "center", gap: 0 }}
    >
      <ActionButton
        label={item.isSaved ? "Remove from read later" : "Read later"}
        pressedBackground={pressedBackground}
        onPress={() => onAction(item.id, "toggleSaved")}
      >
        <BookmarkIcon
          color={item.isSaved ? savedColor : inactiveColor}
          focused={item.isSaved}
          size={ACTION_ICON_SIZE}
        />
      </ActionButton>
      <View ref={more} layout={{ width: 44, height: 44, flexShrink: 0 }}>
        <ActionButton
          label="More article actions"
          pressedBackground={pressedBackground}
          onPress={showMoreActions}
        >
          <MoreIcon color={inactiveColor} size={ACTION_ICON_SIZE} />
        </ActionButton>
      </View>
    </Pressable>
  );
});
function ActionButton({
  children,
  label,
  onPress,
  pressedBackground,
}: {
  children: ReactNode;
  label: string;
  onPress: () => void;
  pressedBackground: string;
}) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      layout={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
      style={{ cornerRadius: 999, background: pressed ? pressedBackground : undefined }}
    >
      {children}
    </Pressable>
  );
}
