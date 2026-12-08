import { SearchNativeIcon } from "@pages/ui/native/icons";
import { BlodeIcon, type BlodeIconProps } from "./blode";

export type SearchIconProps = Omit<BlodeIconProps, "icon">;

export function SearchIcon(props: SearchIconProps) {
  return <BlodeIcon icon={SearchNativeIcon} {...props} />;
}
