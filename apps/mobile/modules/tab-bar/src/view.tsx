// Cross-package host registration: nitro-ui-navigation/src/NativeTabsHost.ts (NitroUI 0.2.1).
// Event envelopes and record defaults map the TabBarViewProps contract in this module.
import {
  processColor,
  registerView,
  viewPropsSetters,
  type SharedViewProps,
} from "nitro-ui-renderer";
import { PagesTabBar, type IconRecord } from "./tabs.nitro";
import type { TabBarIcon, TabBarViewProps } from "./types";

type NativeProps = SharedViewProps &
  Pick<PagesTabBar, "tabs" | "selectedIndex" | "activeTintColor" | "onTabPress">;
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    PagesTabBar: { view: PagesTabBar; props: NativeProps };
  }
}
const NativeTabBarView = registerView("PagesTabBar", () => new PagesTabBar(), {
  ...viewPropsSetters,
  tabs: (view, value) => {
    view.tabs = value;
  },
  selectedIndex: (view, value) => {
    view.selectedIndex = value;
  },
  activeTintColor: (view, value) => {
    view.activeTintColor = value;
  },
  onTabPress: (view, value) => {
    view.onTabPress = value;
  },
});

export function toNativeIcon(icon: TabBarIcon): IconRecord {
  return { ...icon, paths: [...icon.paths] };
}

export function TabBarView(props: TabBarViewProps) {
  return (
    <NativeTabBarView
      {...props}
      tabs={props.tabs.map((tab) => ({
        ...tab,
        icon: toNativeIcon(tab.icon),
        selectedIcon: toNativeIcon(tab.selectedIcon),
      }))}
      activeTintColor={
        props.activeTintColor === undefined ? undefined : processColor(props.activeTintColor)
      }
      onTabPress={
        props.onTabPress ? (event) => props.onTabPress?.({ nativeEvent: event }) : undefined
      }
    />
  );
}
