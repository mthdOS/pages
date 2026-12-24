export { PagesPlatform } from "./platform.nitro";
export { InputTraits, type InputOptions } from "./traits/input.nitro";

export { ScrollTraits, type ScrollMetrics, type ScrollOptions } from "./traits/scroll.nitro";
export {
  PagesServices,
  type NativeAction,
  type SharedContent,
  type PickedDocument,
  type HapticKind,
} from "./services.nitro";

export { AuthServices } from "./auth/services.nitro";

export { LegacyStorage } from "./storage.nitro";

export {
  PagesInteractionView,
  type HitInsets,
  type PointerEvents,
  type DragPoint,
  type DragPhase,
} from "./interaction.nitro";
export { PagesSpinnerView } from "./spinner.nitro";

export { PagesViewTraits } from "./traits/view.nitro";
export { PagesSelectableTextView } from "./selectable.nitro";

export { NavigationTraits } from "./traits/navigation.nitro";

export { AuthNativeView, type AuthViewState } from "./auth/view.nitro";
export { AuthNativeHost } from "./auth/host";

export { nativePlatform, protectedCredentials, type MenuAction } from "./platform";
export { PagesBlurView } from "./blur/view.nitro";
export { PagesBlurTarget } from "./blur/target.nitro";
export { PagesSymbolView } from "./symbol.nitro";

export { AppLinks } from "./links.nitro";

export { PagesRemoteImageView } from "./image.nitro";
export { ReaderPresentation } from "./reader/presentation.nitro";
export { ReaderZoomView } from "./reader/zoom.nitro";
