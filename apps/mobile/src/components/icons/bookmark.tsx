import { BookmarkFilledNativeIcon, BookmarkNativeIcon } from "@pages/ui/native/icons";
import { BlodeIcon, type BlodeIconProps } from "./blode";

export type BookmarkIconProps = Omit<BlodeIconProps, "icon"> & {
  readonly focused?: boolean;
};

export function BookmarkIcon({ focused = false, ...props }: BookmarkIconProps) {
  return <BlodeIcon icon={focused ? BookmarkFilledNativeIcon : BookmarkNativeIcon} {...props} />;
}
