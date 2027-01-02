// Read the same Swift geometry constants through generated Nitro static getters.
import { PagesTabBar } from "./tabs.nitro";
import type { TabBarMetrics } from "./types";
export const tabBarMetrics: TabBarMetrics = {
  get containerHeight() {
    return PagesTabBar.containerHeight;
  },
  get edgeInset() {
    return PagesTabBar.edgeInset;
  },
};
