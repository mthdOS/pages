import { Platform } from "nitro-ui-core";

type EdgeInsets = { top: number; right: number; bottom: number; left: number };

export const SEPARATE_ACTION_WIDTH = 56;
const FLOATING_BAR_SAFE_AREA_TAIL_OVERLAP = 12;
/** Room between a list's last row and the tab window's rounded lower edge. */
const TAB_WINDOW_CONTENT_GUTTER = 12;

export const TAB_BAR_HEIGHT = 56;
const FLOATING_BAR_RADIUS = TAB_BAR_HEIGHT / 2;
/**
 * The tab window's lower corners take the bar's capsule radius, so the two curves stacked above
 * each other read as one family. 28 is also Material 3's extra-large shape.
 */
export const TAB_WINDOW_RADIUS = FLOATING_BAR_RADIUS;
const FALLBACK_SCREEN_CORNER_RADIUS = TAB_BAR_HEIGHT;
/** Standard glyph size for the root tab bar, including the add action. */
export const TAB_BAR_ICON_SIZE = 24;
export const READER_TAB_BAR_HEIGHT = 56;

type FloatingBarInsets = Pick<EdgeInsets, "bottom" | "left" | "right">;

export type FloatingBarPosition = {
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
};

/** Physical lower display corners measured by the native platform. */
export type BottomScreenCornerRadii = {
  readonly bottomLeft: number;
  readonly bottomRight: number;
};

function getConcentricInset(radius: number | undefined) {
  return Math.max(0, (radius ?? FALLBACK_SCREEN_CORNER_RADIUS) - FLOATING_BAR_RADIUS);
}

/**
 * Insets each lower capsule edge by the difference between the display's
 * corner radius and the capsule radius. That makes the two arcs concentric.
 * A persistent Android navigation bar may require a larger safe-area inset.
 */
export function getFloatingBarPosition(
  insets: FloatingBarInsets,
  screenCorners?: BottomScreenCornerRadii,
): FloatingBarPosition {
  const bottomInset = getConcentricInset(
    screenCorners ? Math.min(screenCorners.bottomLeft, screenCorners.bottomRight) : undefined,
  );

  return {
    // A capsule's lower radius plus this inset equals the screen's lower
    // radius. The safety guard only takes over for a persistent Android nav bar.
    bottom: Math.max(bottomInset, insets.bottom - FLOATING_BAR_SAFE_AREA_TAIL_OVERLAP),
    left: Math.max(insets.left, getConcentricInset(screenCorners?.bottomLeft)),
    right: Math.max(insets.right, getConcentricInset(screenCorners?.bottomRight)),
  };
}

/** Where the bar's lower edge rests. iOS mirrors the native `TabsBarRoot.bottomPadding`. */
function getBarRest(insets: FloatingBarInsets) {
  return Platform.OS === "ios"
    ? Math.max(insets.bottom - 10, 8)
    : getFloatingBarPosition(insets).bottom;
}

/**
 * Height of the tray under the tab window: the bar, with the space it rests above the screen's
 * edge repeated above it, so it sits centred between the window and the edge.
 */
export function getTabTrayHeight(insets: FloatingBarInsets) {
  return getBarRest(insets) * 2 + TAB_BAR_HEIGHT;
}

/**
 * Bottom room a scrolling screen keeps. Tab screens live in the window above the tray, where
 * nothing covers them, so this only clears the window's rounded corners, or the home indicator
 * on a screen that reaches the edge.
 */
export function getTabBarOcclusionHeight(insets: FloatingBarInsets) {
  return Math.max(insets.bottom, TAB_WINDOW_CONTENT_GUTTER);
}

export const getReaderTabBarOcclusionHeight = getTabBarOcclusionHeight;
