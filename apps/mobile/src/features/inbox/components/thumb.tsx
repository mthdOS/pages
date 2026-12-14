import { View, useColorScheme, type SharedViewProps } from "nitro-ui-renderer";
import { RemoteImage } from "@ui/image";
import { getMobileSurfaceTheme } from "@/theme/surfaces";

type ThumbProps = {
  readonly url: string;
  /** Keeps a recycled cell from showing the previous article's image while the next one loads. */
  readonly articleId: string;
  readonly radius: number;
  readonly layout: SharedViewProps["layout"];
};

/** A rounded article image with the 1 px edge that gives images depth on both themes. */
export function Thumb({ url, articleId, radius, layout }: ThumbProps) {
  const scheme = useColorScheme();
  const theme = getMobileSurfaceTheme(scheme);
  return (
    <View
      layout={{ overflow: "hidden", flexShrink: 0, ...layout }}
      style={{ cornerCurve: "continuous", cornerRadius: radius, background: theme.secondary }}
    >
      <RemoteImage
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        layout={{ width: "100%", height: "100%" }}
        recyclingKey={articleId}
        resizeMode="cover"
        transition={150}
        url={url}
      />
      <View
        isUserInteractionEnabled={false}
        layout={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderWidth: 1 }}
        style={{
          cornerCurve: "continuous",
          cornerRadius: radius,
          borderColor: scheme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)",
        }}
      />
    </View>
  );
}
