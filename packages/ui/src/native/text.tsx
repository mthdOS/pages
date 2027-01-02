// Stock font/layout/color contract: https://nitro-ui.com/docs/components/text
// Native trait application is app-owned because these options are absent from stock0.2.1 TextProps.
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type RefAttributes,
} from "react";
import {
  Text as NativeText,
  processColor,
  registerView,
  viewPropsSetters,
  type TextProps as NativeTextProps,
} from "nitro-ui-renderer";
import { Label } from "nitro-ui-renderer/hybrids";
import { PagesSelectableTextView, nativePlatform } from "@pages/mobile-platform";
import { accessibilityOptions, type AccessibilityProps } from "./accessibility";

// App-owned selection view, using stock Label as the font/attributed-text resolver only.
// Native view owns intrinsic measurement through public NitroLayout C ABI; donor is never mounted.
// Only the stock Text tag consumes string children; this custom view receives the text property.
// https://github.com/margelo/nitro-ui/blob/1ff4958c465bd6f33d941ce4bd6367f1fd9ff407/packages/nitro-ui-renderer/src/NitroRendererHostConfig.ts#L74-L79
function selectableLabel(view: PagesSelectableTextView): Label {
  const source = view.source;
  if (!source) throw new Error("Selectable text has no font resolver");
  return source;
}
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    PagesSelectableTextView: {
      view: PagesSelectableTextView;
      props: Omit<NativeTextProps, "children">;
    };
  }
}
const SelectableTextHost = registerView(
  "PagesSelectableTextView",
  () => {
    const view = new PagesSelectableTextView();
    view.source = new Label();
    return view;
  },
  {
    ...viewPropsSetters,
    text: (view, value) => {
      selectableLabel(view).text = value;
    },
    color: (view, value) => {
      selectableLabel(view).color = value === undefined ? 0x000000ff : processColor(value);
    },
    font: (view, value) => {
      selectableLabel(view).font = value;
    },
    fontSize: (view, value) => {
      selectableLabel(view).fontSize = value ?? 17;
    },
    fontWeight: (view, value) => {
      selectableLabel(view).fontWeight = value ?? "regular";
    },
    lineHeight: (view, value) => {
      selectableLabel(view).lineHeight = value;
    },
    textAlign: (view, value) => {
      selectableLabel(view).textAlign = value;
    },
    numberOfLines: (view, value) => {
      selectableLabel(view).numberOfLines = value ?? 0;
    },
    ellipsizeMode: (view, value) => {
      selectableLabel(view).ellipsizeMode = value ?? "tail";
    },
  },
);

export type TextProps = Omit<NativeTextProps, "children"> &
  RefAttributes<Label> &
  AccessibilityProps & {
    children?: string | number | readonly (string | number)[];
    selectable?: boolean;
    tracking?: number;
    tabularNumbers?: boolean;
    allowFontScaling?: boolean;
    maxFontSizeMultiplier?: number;
    minimumScaleFactor?: number;
    allowsTightening?: boolean;
  };
export function Text({
  ref: forwardedRef,
  children,
  selectable = false,
  tracking,
  tabularNumbers,
  allowFontScaling,
  maxFontSizeMultiplier,
  minimumScaleFactor,
  allowsTightening,
  accessible = true,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole,
  accessibilityElementsHidden,
  importantForAccessibility,
  accessibilityState,
  accessibilityValue,
  testID,
  ...props
}: TextProps) {
  useSyncExternalStore(
    (notify) => {
      const subscription = nativePlatform.addTextMetricsListener(notify);
      return () => subscription.remove();
    },
    () => nativePlatform.getTextMetricsVersion(),
    () => nativePlatform.getTextMetricsVersion(),
  );
  const nativeRef = useRef<Label | null>(null);
  const selectionRef = useRef<PagesSelectableTextView | null>(null);
  const ref = useCallback(
    (value: Label | null) => {
      nativeRef.current = value;
      if (typeof forwardedRef === "function") forwardedRef(value);
      else if (forwardedRef) forwardedRef.current = value;
    },
    [forwardedRef],
  );
  const selectionHostRef = useCallback(
    (value: PagesSelectableTextView | null) => {
      selectionRef.current = value;
      ref(value?.source ?? null);
    },
    [ref],
  );
  // Run after every native label update: HybridLabel.afterUpdate rebuilds attributed text,
  // so applying tracking only at mount would be overwritten by later text/font changes.
  useLayoutEffect(() => {
    const label = nativeRef.current;
    if (!label) return;
    nativePlatform.configureText(label, {
      tracking,
      tabularNumbers,
      allowFontScaling,
      maxFontSizeMultiplier,
      minimumScaleFactor,
      allowsTightening,
    });
    nativePlatform.configureAccessibility(
      selectionRef.current ?? label,
      accessibilityOptions({
        accessible,
        accessibilityLabel,
        accessibilityHint,
        accessibilityRole,
        accessibilityElementsHidden,
        importantForAccessibility,
        accessibilityState,
        accessibilityValue,
        testID,
      }),
    );
    selectionRef.current?.refresh();
  });
  const content =
    children === undefined || typeof children === "string"
      ? children
      : typeof children === "number"
        ? String(children)
        : children.map(String);
  return selectable ? (
    <SelectableTextHost
      {...props}
      ref={selectionHostRef}
      text={
        content === undefined ? props.text : Array.isArray(content) ? content.join("") : content
      }
    />
  ) : (
    <NativeText {...props} ref={ref}>
      {content}
    </NativeText>
  );
}
