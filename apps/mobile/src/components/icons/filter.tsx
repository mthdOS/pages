import { FilterAscFilledNativeIcon, FilterAscNativeIcon } from "@pages/ui/native/icons";
import { BlodeIcon, type BlodeIconProps } from "./blode";

export type FilterIconProps = Omit<BlodeIconProps, "icon"> & {
  readonly focused?: boolean;
};

export function FilterIcon({ focused = false, ...props }: FilterIconProps) {
  return <BlodeIcon icon={focused ? FilterAscFilledNativeIcon : FilterAscNativeIcon} {...props} />;
}
