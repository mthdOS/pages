import { DotGrid1x3HorizontalFilledNativeIcon } from "@pages/ui/native/icons";
import { BlodeIcon, type BlodeIconProps } from "./blode";

export type DotGridIconProps = Omit<BlodeIconProps, "icon">;

export function DotGridIcon(props: DotGridIconProps) {
  return <BlodeIcon icon={DotGrid1x3HorizontalFilledNativeIcon} {...props} />;
}
