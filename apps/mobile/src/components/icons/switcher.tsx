import { ChevronsUpDownNativeIcon } from "@pages/ui/native/icons";
import { BlodeIcon, type BlodeIconProps } from "./blode";

export type SwitcherIconProps = Omit<BlodeIconProps, "icon">;

export function SwitcherIcon(props: SwitcherIconProps) {
  return <BlodeIcon icon={ChevronsUpDownNativeIcon} {...props} />;
}
