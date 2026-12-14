import { ArrowShareRightNativeIcon } from "@pages/ui/native/icons";
import { BlodeIcon, type BlodeIconProps } from "./blode";

export type ShareIconProps = Omit<BlodeIconProps, "icon">;

export function ShareIcon(props: ShareIconProps) {
  return <BlodeIcon icon={ArrowShareRightNativeIcon} {...props} />;
}
