import { EllipsisNativeIcon } from "@pages/ui/native/icons";
import { BlodeIcon, type BlodeIconProps } from "./blode";

export type MoreIconProps = Omit<BlodeIconProps, "icon">;

export function MoreIcon(props: MoreIconProps) {
  return <BlodeIcon icon={EllipsisNativeIcon} {...props} />;
}
