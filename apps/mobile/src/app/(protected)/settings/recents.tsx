import { Stack } from "@lib/navigation";
import { useState } from "react";
import { RecentsScreen } from "@features/recents/views/recents";
import { RECENT_RANGES, type RecentRange } from "@features/recents/lib/range";
import { SettingsDetailToolbar } from "@features/settings/components/toolbar";
import { useTheme } from "@ui/glass/use-theme";

export default function SettingsRecentsRoute() {
  const { colors } = useTheme();
  const [range, setRange] = useState<RecentRange>("all");

  return (
    <>
      <RecentsScreen range={range} showHeader={false} title="Recents" />
      <SettingsDetailToolbar title="Recents" />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu
          accessibilityLabel="Filter by date"
          icon="line.3.horizontal.decrease"
          tintColor={colors.foreground}
        >
          {RECENT_RANGES.map((option) => (
            <Stack.Toolbar.MenuAction
              isOn={range === option.id}
              key={option.id}
              onPress={() => setRange(option.id)}
            >
              {option.label}
            </Stack.Toolbar.MenuAction>
          ))}
        </Stack.Toolbar.Menu>
      </Stack.Toolbar>
    </>
  );
}
