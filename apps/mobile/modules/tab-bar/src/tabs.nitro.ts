// Native binding pattern: https://nitro-ui.com/docs/native-modules
// Cross-package native views: nitro-ui-navigation/src/specs/NavigationTabs.nitro.ts (0.2.1).
import { iOS } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";
export * from "#nitro/PagesTabBar";
export * from "#nitro/PagesIconMenu";

export interface IconPathRecord {
  d: string;
  fillRule?: string;
  strokeWidth?: number;
}

export interface IconRecord {
  viewBox: string;
  rotation?: number;
  paths: IconPathRecord[];
}

export interface TabItemRecord {
  key: string;
  label: string;
  icon: IconRecord;
  selectedIcon: IconRecord;
}

export interface IconMenuItemRecord {
  id: string;
  title: string;
  checked: boolean;
  icon: IconRecord;
}

export interface TabPressEvent {
  index: number;
}

@iOS({ language: "swift", implementation: { className: "HybridPagesTabBar" } })
export declare class PagesTabBar extends View {
  static readonly containerHeight: number;
  static readonly edgeInset: number;
  public constructor();
  tabs: TabItemRecord[];
  selectedIndex: number;
  activeTintColor?: number;
  onTabPress?: (event: TabPressEvent) => void;
}

@iOS({ language: "swift", implementation: { className: "HybridPagesIconMenu" } })
export declare class PagesIconMenu extends View {
  public constructor();
  items: IconMenuItemRecord[];
  symbol?: string;
  tintColor?: number;
  accessibilityLabel?: string;
  onSelect?: (id: string) => void;
}
