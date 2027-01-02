import {
  CompassPointerFilledNativeIcon,
  CompassPointerNativeIcon,
  LayoutAlignBottomFilledNativeIcon,
  LayoutAlignBottomNativeIcon,
} from "@pages/ui/native/icons";
import { useColorScheme } from "nitro-ui-renderer";
import { toTabBarIcon } from "./icon";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { TabBarView, type TabBarItem } from "../../../modules/tab-bar";
import type { TabBarProps } from "./types";

/** The compass pointer is drawn pointing up; tilt it to the right like a compass needle. */
const EXPLORE_ICON_TILT = 45;

const TABS: readonly TabBarItem[] = [
  {
    key: "inbox",
    label: "Feeds",
    icon: toTabBarIcon(LayoutAlignBottomNativeIcon),
    selectedIcon: toTabBarIcon(LayoutAlignBottomFilledNativeIcon),
  },
  {
    key: "explore",
    label: "Explore articles",
    icon: toTabBarIcon(CompassPointerNativeIcon, EXPLORE_ICON_TILT),
    selectedIcon: toTabBarIcon(CompassPointerFilledNativeIcon, EXPLORE_ICON_TILT),
  },
];

/** Tab bar drawn natively in SwiftUI by the local `tab-bar` module, from the `Tabs` source. */
export function TabBar({ navigation, onTabChange, state }: TabBarProps) {
  const scheme = useColorScheme();
  const selectedIndex = Math.min(Math.max(state?.index ?? 0, 0), TABS.length - 1);

  function handleTabPress({ nativeEvent: { index } }: { nativeEvent: { index: number } }) {
    onTabChange?.(index);

    const route = state?.routes[index];
    if (!state || !navigation || !route) return;
    const event = navigation.emit({ canPreventDefault: true, target: route.key, type: "tabPress" });
    if (state.index !== index && !event.defaultPrevented) {
      navigation.navigate(route.name, route.params);
    }
  }

  return (
    <TabBarView
      activeTintColor={getMobileSurfaceTheme(scheme).matchaText}
      onTabPress={handleTabPress}
      selectedIndex={selectedIndex}
      // Spans the screen so the long-press menu can open above the bar; touches outside the bar
      // pass through natively. Screens reserve only the bar itself (`getTabBarOcclusionHeight`).
      layout={{ bottom: 0, left: 0, position: "absolute", right: 0, top: 0 }}
      tabs={TABS}
    />
  );
}

export default TabBar;
export type { TabBarProps };
