import { RssNativeIcon } from "@pages/ui/native/icons";
import { BlodeIcon, type BlodeIconProps } from "./blode";

export type RssIconProps = Omit<BlodeIconProps, "icon">;

export function RssIcon(props: RssIconProps) {
  return <BlodeIcon icon={RssNativeIcon} {...props} />;
}
