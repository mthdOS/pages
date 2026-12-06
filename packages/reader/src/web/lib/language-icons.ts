/* oxlint-disable max-lines -- static logo geometry, not logic */
/**
 * Language logos for the code block header, bundled as static data. Nothing here is fetched at
 * runtime: the reader works offline and under a strict CSP.
 *
 * Source: SVGL (https://svgl.app), `GET https://api.svgl.app/svg/<file>.svg` (svgo-optimised).
 * The logos are trademarks of their owners and are used only to name the language. A logo that is
 * a single near-black or near-white fill (Rust, Markdown, Bash, JSON) uses `currentColor` so it
 * reads on both themes; the rest keep their brand colours. SVGL has no logo for SQL or YAML, and
 * `xml` is labelled "HTML" by the reader, so it uses the HTML5 logo. Languages without a logo use
 * a Blode glyph (MIT) rather than another product's logo.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

export type IconNode = {
  readonly tag:
    | "path"
    | "rect"
    | "circle"
    | "g"
    | "defs"
    | "linearGradient"
    | "radialGradient"
    | "stop";
  readonly attrs: Readonly<Record<string, string>>;
  readonly children?: readonly IconNode[];
};

export type LanguageIcon = {
  readonly viewBox: string;
  readonly nodes: readonly IconNode[];
};

/** Keyed by the highlight.js language id the reader resolved (`xml` is rendered as HTML). */
export const LANGUAGE_ICONS: Readonly<Record<string, LanguageIcon>> = {
  typescript: {
    viewBox: "0 0 256 256",
    nodes: [
      {
        tag: "path",
        attrs: {
          d: "M20 0h216c11.046 0 20 8.954 20 20v216c0 11.046-8.954 20-20 20H20c-11.046 0-20-8.954-20-20V20C0 8.954 8.954 0 20 0Z",
          fill: "#3178C6",
        },
      },
      {
        tag: "path",
        attrs: {
          d: "M150.518 200.475v27.62c4.492 2.302 9.805 4.028 15.938 5.179 6.133 1.151 12.597 1.726 19.393 1.726 6.622 0 12.914-.633 18.874-1.899 5.96-1.266 11.187-3.352 15.678-6.257 4.492-2.906 8.048-6.704 10.669-11.394 2.62-4.689 3.93-10.486 3.93-17.391 0-5.006-.749-9.394-2.246-13.163a30.748 30.748 0 0 0-6.479-10.055c-2.821-2.935-6.205-5.567-10.149-7.898-3.945-2.33-8.394-4.531-13.347-6.602-3.628-1.497-6.881-2.949-9.761-4.359-2.879-1.41-5.327-2.848-7.342-4.316-2.016-1.467-3.571-3.021-4.665-4.661-1.094-1.64-1.641-3.495-1.641-5.567 0-1.899.489-3.61 1.468-5.135s2.362-2.834 4.147-3.927c1.785-1.094 3.973-1.942 6.565-2.547 2.591-.604 5.471-.906 8.638-.906 2.304 0 4.737.173 7.299.518 2.563.345 5.14.877 7.732 1.597a53.669 53.669 0 0 1 7.558 2.719 41.7 41.7 0 0 1 6.781 3.797v-25.807c-4.204-1.611-8.797-2.805-13.778-3.582-4.981-.777-10.697-1.165-17.147-1.165-6.565 0-12.784.705-18.658 2.115-5.874 1.409-11.043 3.61-15.506 6.602-4.463 2.993-7.99 6.805-10.582 11.437-2.591 4.632-3.887 10.17-3.887 16.615 0 8.228 2.375 15.248 7.127 21.06 4.751 5.811 11.963 10.731 21.638 14.759a291.458 291.458 0 0 1 10.625 4.575c3.283 1.496 6.119 3.049 8.509 4.66 2.39 1.611 4.276 3.366 5.658 5.265 1.382 1.899 2.073 4.057 2.073 6.474a9.901 9.901 0 0 1-1.296 4.963c-.863 1.524-2.174 2.848-3.93 3.97-1.756 1.122-3.945 1.999-6.565 2.632-2.62.633-5.687.95-9.2.95-5.989 0-11.92-1.05-17.794-3.151-5.875-2.1-11.317-5.25-16.327-9.451Zm-46.036-68.733H140V109H41v22.742h35.345V233h28.137V131.742Z",
          fill: "#FFF",
        },
      },
    ],
  },
  javascript: {
    viewBox: "0 0 1052 1052",
    nodes: [
      { tag: "path", attrs: { fill: "#f0db4f", d: "M0 0h1052v1052H0z" } },
      {
        tag: "path",
        attrs: {
          d: "M965.9 801.1c-7.7-48-39-88.3-131.7-125.9-32.2-14.8-68.1-25.399-78.8-49.8-3.8-14.2-4.3-22.2-1.9-30.8 6.9-27.9 40.2-36.6 66.6-28.6 17 5.7 33.1 18.801 42.8 39.7 45.4-29.399 45.3-29.2 77-49.399-11.6-18-17.8-26.301-25.4-34-27.3-30.5-64.5-46.2-124-45-10.3 1.3-20.699 2.699-31 4-29.699 7.5-58 23.1-74.6 44-49.8 56.5-35.6 155.399 25 196.1 59.7 44.8 147.4 55 158.6 96.9 10.9 51.3-37.699 67.899-86 62-35.6-7.4-55.399-25.5-76.8-58.4-39.399 22.8-39.399 22.8-79.899 46.1 9.6 21 19.699 30.5 35.8 48.7 76.2 77.3 266.899 73.5 301.1-43.5 1.399-4.001 10.6-30.801 3.199-72.101zm-394-317.6h-98.4c0 85-.399 169.4-.399 254.4 0 54.1 2.8 103.7-6 118.9-14.4 29.899-51.7 26.2-68.7 20.399-17.3-8.5-26.1-20.6-36.3-37.699-2.8-4.9-4.9-8.7-5.601-9-26.699 16.3-53.3 32.699-80 49 13.301 27.3 32.9 51 58 66.399 37.5 22.5 87.9 29.4 140.601 17.3 34.3-10 63.899-30.699 79.399-62.199 22.4-41.3 17.6-91.3 17.4-146.6.5-90.2 0-180.4 0-270.9z",
          fill: "#323330",
        },
      },
    ],
  },
  python: {
    viewBox: "16 16 32 32",
    nodes: [
      {
        tag: "path",
        attrs: {
          fill: "url(#a)",
          d: "M31.885 16c-8.124 0-7.617 3.523-7.617 3.523l.01 3.65h7.752v1.095H21.197S16 23.678 16 31.876c0 8.196 4.537 7.906 4.537 7.906h2.708v-3.804s-.146-4.537 4.465-4.537h7.688s4.32.07 4.32-4.175v-7.019S40.374 16 31.885 16zm-4.275 2.454a1.394 1.394 0 1 1 0 2.79 1.393 1.393 0 0 1-1.395-1.395c0-.771.624-1.395 1.395-1.395z",
        },
      },
      {
        tag: "path",
        attrs: {
          fill: "url(#b)",
          d: "M32.115 47.833c8.124 0 7.617-3.523 7.617-3.523l-.01-3.65H31.97v-1.095h10.832S48 40.155 48 31.958c0-8.197-4.537-7.906-4.537-7.906h-2.708v3.803s.146 4.537-4.465 4.537h-7.688s-4.32-.07-4.32 4.175v7.019s-.656 4.247 7.833 4.247zm4.275-2.454a1.393 1.393 0 0 1-1.395-1.395 1.394 1.394 0 1 1 1.395 1.395z",
        },
      },
      {
        tag: "defs",
        attrs: {},
        children: [
          {
            tag: "linearGradient",
            attrs: {
              id: "a",
              x1: "19.075",
              x2: "34.898",
              y1: "18.782",
              y2: "34.658",
              gradientUnits: "userSpaceOnUse",
            },
            children: [
              { tag: "stop", attrs: { "stop-color": "#387EB8" } },
              { tag: "stop", attrs: { offset: "1", "stop-color": "#366994" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: {
              id: "b",
              x1: "28.809",
              x2: "45.803",
              y1: "28.882",
              y2: "45.163",
              gradientUnits: "userSpaceOnUse",
            },
            children: [
              { tag: "stop", attrs: { "stop-color": "#FFE052" } },
              { tag: "stop", attrs: { offset: "1", "stop-color": "#FFC331" } },
            ],
          },
        ],
      },
    ],
  },
  ruby: {
    viewBox: "0 0 256 255",
    nodes: [
      {
        tag: "defs",
        attrs: {},
        children: [
          {
            tag: "linearGradient",
            attrs: { x1: "84.8%", y1: "111.4%", x2: "58.3%", y2: "64.6%", id: "a" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#FB7655", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#FB7655", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#E42B1E", offset: "41%" } },
              { tag: "stop", attrs: { "stop-color": "#900", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#900", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "116.7%", y1: "60.9%", x2: "1.7%", y2: "19.3%", id: "b" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#871101", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#871101", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#911209", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#911209", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "75.8%", y1: "219.3%", x2: "39%", y2: "7.8%", id: "c" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#871101", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#871101", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#911209", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#911209", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "50%", y1: "7.2%", x2: "66.5%", y2: "79.1%", id: "d" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#FFF", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#FFF", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#E57252", offset: "23%" } },
              { tag: "stop", attrs: { "stop-color": "#DE3B20", offset: "46%" } },
              { tag: "stop", attrs: { "stop-color": "#A60003", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#A60003", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "46.2%", y1: "16.3%", x2: "49.9%", y2: "83%", id: "e" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#FFF", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#FFF", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#E4714E", offset: "23%" } },
              { tag: "stop", attrs: { "stop-color": "#BE1A0D", offset: "56%" } },
              { tag: "stop", attrs: { "stop-color": "#A80D00", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#A80D00", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "37%", y1: "15.6%", x2: "49.5%", y2: "92.5%", id: "f" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#FFF", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#FFF", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#E46342", offset: "18%" } },
              { tag: "stop", attrs: { "stop-color": "#C82410", offset: "40%" } },
              { tag: "stop", attrs: { "stop-color": "#A80D00", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#A80D00", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "13.6%", y1: "58.3%", x2: "85.8%", y2: "-46.7%", id: "g" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#FFF", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#FFF", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#C81F11", offset: "54%" } },
              { tag: "stop", attrs: { "stop-color": "#BF0905", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#BF0905", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "27.6%", y1: "21.1%", x2: "50.7%", y2: "79.1%", id: "h" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#FFF", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#FFF", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#DE4024", offset: "31%" } },
              { tag: "stop", attrs: { "stop-color": "#BF190B", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#BF190B", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "-20.7%", y1: "122.3%", x2: "104.2%", y2: "-6.3%", id: "i" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#BD0012", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#BD0012", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#FFF", offset: "7%" } },
              { tag: "stop", attrs: { "stop-color": "#FFF", offset: "17%" } },
              { tag: "stop", attrs: { "stop-color": "#C82F1C", offset: "27%" } },
              { tag: "stop", attrs: { "stop-color": "#820C01", offset: "33%" } },
              { tag: "stop", attrs: { "stop-color": "#A31601", offset: "46%" } },
              { tag: "stop", attrs: { "stop-color": "#B31301", offset: "72%" } },
              { tag: "stop", attrs: { "stop-color": "#E82609", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#E82609", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "58.8%", y1: "65.2%", x2: "12%", y2: "50.1%", id: "j" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#8C0C01", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#8C0C01", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#990C00", offset: "54%" } },
              { tag: "stop", attrs: { "stop-color": "#A80D0E", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#A80D0E", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "79.3%", y1: "62.8%", x2: "23.1%", y2: "17.9%", id: "k" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#7E110B", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#7E110B", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#9E0C00", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#9E0C00", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "92.9%", y1: "74.1%", x2: "59.8%", y2: "39.7%", id: "l" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#79130D", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#79130D", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#9E120B", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#9E120B", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "56.6%", y1: "101.7%", x2: "3.1%", y2: "12%", id: "o" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#8B2114", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#8B2114", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#9E100A", offset: "43%" } },
              { tag: "stop", attrs: { "stop-color": "#B3100C", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#B3100C", offset: "100%" } },
            ],
          },
          {
            tag: "linearGradient",
            attrs: { x1: "30.9%", y1: "35.6%", x2: "92.5%", y2: "100.7%", id: "p" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#B31000", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#B31000", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#910F08", offset: "44%" } },
              { tag: "stop", attrs: { "stop-color": "#791C12", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#791C12", offset: "100%" } },
            ],
          },
          {
            tag: "radialGradient",
            attrs: { cx: "32%", cy: "40.2%", fx: "32%", fy: "40.2%", r: "69.6%", id: "m" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#A80D00", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#A80D00", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#7E0E08", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#7E0E08", offset: "100%" } },
            ],
          },
          {
            tag: "radialGradient",
            attrs: { cx: "13.5%", cy: "40.9%", fx: "13.5%", fy: "40.9%", r: "88.4%", id: "n" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#A30C00", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#A30C00", offset: "0%" } },
              { tag: "stop", attrs: { "stop-color": "#800E08", offset: "99%" } },
              { tag: "stop", attrs: { "stop-color": "#800E08", offset: "100%" } },
            ],
          },
        ],
      },
      {
        tag: "path",
        attrs: { d: "M197.5 167.8 51.9 254.2l188.5-12.8 14.5-190-57.4 116.4Z", fill: "url(#a)" },
      },
      {
        tag: "path",
        attrs: { d: "m240.7 241.3-16.2-111.8-44.1 58.2 60.3 53.6Z", fill: "url(#b)" },
      },
      { tag: "path", attrs: { d: "m240.9 241.3-118.7-9.4-69.6 22 188.3-12.6Z", fill: "url(#c)" } },
      { tag: "path", attrs: { d: "m52.7 254 29.7-97.1-65.2 13.9L52.7 254Z", fill: "url(#d)" } },
      { tag: "path", attrs: { d: "M180.4 188 153 81.3l-78 73.2L180.3 188Z", fill: "url(#e)" } },
      { tag: "path", attrs: { d: "m248.7 82.7-73.8-60.2-20.5 66.4 94.3-6.2Z", fill: "url(#f)" } },
      { tag: "path", attrs: { d: "m214.2 1-43.4 24L143.4.7l70.8.3Z", fill: "url(#g)" } },
      { tag: "path", attrs: { d: "m0 203.4 18.2-33.2-14.7-39.5L0 203.4Z", fill: "url(#h)" } },
      {
        tag: "path",
        attrs: {
          d: "m2.5 129.5 14.8 42L81.6 157 155 88.8 175.7 23 143 0 87.6 20.8C70.1 37 36.3 69 35 69.8c-1.2.6-22.4 40.6-32.5 59.7Z",
          fill: "#FFF",
        },
      },
      {
        tag: "path",
        attrs: {
          d: "M54.4 54c37.9-37.4 86.7-59.6 105.4-40.7 18.8 18.9-1 64.8-39 102.3-37.8 37.5-86 61-104.7 42-18.8-18.8.5-66 38.3-103.5Z",
          fill: "url(#i)",
        },
      },
      {
        tag: "path",
        attrs: { d: "m52.7 254 29.5-97.5 97.6 31.4c-35.3 33.1-74.6 61-127 66Z", fill: "url(#j)" },
      },
      {
        tag: "path",
        attrs: { d: "m155 88.6 25.2 99.3c29.5-31 56-64.3 68.9-105.6l-94 6.3Z", fill: "url(#k)" },
      },
      {
        tag: "path",
        attrs: {
          d: "M248.8 82.8c10-30.2 12.4-73.7-35-81.8l-38.7 21.5 73.7 60.3Z",
          fill: "url(#l)",
        },
      },
      {
        tag: "path",
        attrs: { d: "M0 203c1.4 50 37.4 50.7 52.8 51.1l-35.5-82.9L0 203Z", fill: "#9E1209" },
      },
      {
        tag: "path",
        attrs: { d: "m155.2 88.8 69.3 42.4c1.4.8 19.7-30.8 23.8-48.6l-93 6.2Z", fill: "url(#m)" },
      },
      {
        tag: "path",
        attrs: {
          d: "m82.1 156.5 39.3 75.9c23.3-12.7 41.5-28 58.1-44.5l-97.4-31.4Z",
          fill: "url(#n)",
        },
      },
      {
        tag: "path",
        attrs: {
          d: "m17.2 171.3-5.6 66.4c10.5 14.3 25 15.6 40.1 14.5-11-27.4-32.9-82-34.5-80.9Z",
          fill: "url(#o)",
        },
      },
      {
        tag: "path",
        attrs: { d: "m174.8 22.7 78.1 11C248.8 16 236 4.5 214.1 1l-39.3 21.7Z", fill: "url(#p)" },
      },
    ],
  },
  rust: {
    viewBox: "0 0 224 224",
    nodes: [
      {
        tag: "path",
        attrs: {
          fill: "currentColor",
          d: "M218.46 109.358l-9.062-5.614c-.076-.882-.162-1.762-.258-2.642l7.803-7.265a3.107 3.107 0 00.933-2.89 3.093 3.093 0 00-1.967-2.312l-9.97-3.715c-.25-.863-.512-1.72-.781-2.58l6.214-8.628a3.114 3.114 0 00-.592-4.263 3.134 3.134 0 00-1.431-.637l-10.507-1.709a80.869 80.869 0 00-1.263-2.353l4.417-9.7a3.12 3.12 0 00-.243-3.035 3.106 3.106 0 00-2.705-1.385l-10.671.372a85.152 85.152 0 00-1.685-2.044l2.456-10.381a3.125 3.125 0 00-3.762-3.763l-10.384 2.456a88.996 88.996 0 00-2.047-1.684l.373-10.671a3.11 3.11 0 00-1.385-2.704 3.127 3.127 0 00-3.034-.246l-9.681 4.417c-.782-.429-1.567-.854-2.353-1.265l-1.713-10.506a3.098 3.098 0 00-1.887-2.373 3.108 3.108 0 00-3.014.35l-8.628 6.213c-.85-.27-1.703-.53-2.56-.778l-3.716-9.97a3.111 3.111 0 00-2.311-1.97 3.134 3.134 0 00-2.89.933l-7.266 7.802a93.746 93.746 0 00-2.643-.258l-5.614-9.082A3.125 3.125 0 00111.97 4c-1.09 0-2.085.56-2.642 1.478l-5.615 9.081a93.32 93.32 0 00-2.642.259l-7.266-7.802a3.13 3.13 0 00-2.89-.933 3.106 3.106 0 00-2.312 1.97l-3.715 9.97c-.857.247-1.71.506-2.56.778L73.7 12.588a3.101 3.101 0 00-3.014-.35A3.127 3.127 0 0068.8 14.61l-1.713 10.506c-.79.41-1.575.832-2.353 1.265l-9.681-4.417a3.125 3.125 0 00-4.42 2.95l.372 10.67c-.69.553-1.373 1.115-2.048 1.685l-10.383-2.456a3.143 3.143 0 00-2.93.832 3.124 3.124 0 00-.833 2.93l2.436 10.383a93.897 93.897 0 00-1.68 2.043l-10.672-.372a3.138 3.138 0 00-2.704 1.385 3.126 3.126 0 00-.246 3.035l4.418 9.7c-.43.779-.855 1.563-1.266 2.353l-10.507 1.71a3.097 3.097 0 00-2.373 1.886 3.117 3.117 0 00.35 3.013l6.214 8.628a89.12 89.12 0 00-.78 2.58l-9.97 3.715a3.117 3.117 0 00-1.035 5.202l7.803 7.265c-.098.879-.184 1.76-.258 2.642l-9.062 5.614A3.122 3.122 0 004 112.021c0 1.092.56 2.084 1.478 2.642l9.062 5.614c.074.882.16 1.762.258 2.642l-7.803 7.265a3.117 3.117 0 001.034 5.201l9.97 3.716a110 110 0 00.78 2.58l-6.212 8.627a3.112 3.112 0 00.6 4.27c.419.33.916.547 1.443.63l10.507 1.709c.407.792.83 1.576 1.265 2.353l-4.417 9.68a3.126 3.126 0 002.95 4.42l10.65-.374c.553.69 1.115 1.372 1.685 2.047l-2.435 10.383a3.09 3.09 0 00.831 2.91 3.117 3.117 0 002.931.83l10.384-2.436a82.268 82.268 0 002.047 1.68l-.371 10.671a3.11 3.11 0 001.385 2.704 3.125 3.125 0 003.034.241l9.681-4.416c.779.432 1.563.854 2.353 1.265l1.713 10.505a3.147 3.147 0 001.887 2.395 3.111 3.111 0 003.014-.349l8.628-6.213c.853.271 1.71.535 2.58.783l3.716 9.969a3.112 3.112 0 002.312 1.967 3.112 3.112 0 002.89-.933l7.266-7.802c.877.101 1.761.186 2.642.264l5.615 9.061a3.12 3.12 0 002.642 1.478 3.165 3.165 0 002.663-1.478l5.614-9.061c.884-.078 1.765-.163 2.643-.264l7.265 7.802a3.106 3.106 0 002.89.933 3.105 3.105 0 002.312-1.967l3.716-9.969c.863-.248 1.719-.512 2.58-.783l8.629 6.213a3.12 3.12 0 004.9-2.045l1.713-10.506c.793-.411 1.577-.838 2.353-1.265l9.681 4.416a3.13 3.13 0 003.035-.241 3.126 3.126 0 001.385-2.704l-.372-10.671a81.794 81.794 0 002.046-1.68l10.383 2.436a3.123 3.123 0 003.763-3.74l-2.436-10.382a84.588 84.588 0 001.68-2.048l10.672.374a3.104 3.104 0 002.704-1.385 3.118 3.118 0 00.244-3.035l-4.417-9.68c.43-.779.852-1.563 1.263-2.353l10.507-1.709a3.08 3.08 0 002.373-1.886 3.11 3.11 0 00-.35-3.014l-6.214-8.627c.272-.857.532-1.717.781-2.58l9.97-3.716a3.109 3.109 0 001.967-2.311 3.107 3.107 0 00-.933-2.89l-7.803-7.265c.096-.88.182-1.761.258-2.642l9.062-5.614a3.11 3.11 0 001.478-2.642 3.157 3.157 0 00-1.476-2.663h-.064zm-60.687 75.337c-3.468-.747-5.656-4.169-4.913-7.637a6.412 6.412 0 017.617-4.933c3.468.741 5.676 4.169 4.933 7.637a6.414 6.414 0 01-7.617 4.933h-.02zm-3.076-20.847c-3.158-.677-6.275 1.334-6.936 4.5l-3.22 15.026c-9.929 4.5-21.055 7.018-32.614 7.018-11.89 0-23.12-2.622-33.234-7.328l-3.22-15.026c-.677-3.158-3.778-5.18-6.936-4.499l-13.273 2.848a80.222 80.222 0 01-6.853-8.091h64.61c.731 0 1.218-.132 1.218-.797v-22.91c0-.665-.487-.797-1.218-.797H94.133v-14.469h20.415c1.864 0 9.97.533 12.551 10.898.811 3.179 2.601 13.54 3.818 16.863 1.214 3.715 6.152 11.146 11.415 11.146h32.202c.365 0 .755-.041 1.166-.116a80.56 80.56 0 01-7.307 8.587l-13.583-2.911-.113.058zm-89.38 20.537a6.407 6.407 0 01-7.617-4.933c-.74-3.467 1.462-6.894 4.934-7.637a6.417 6.417 0 017.617 4.933c.74 3.468-1.464 6.894-4.934 7.637zm-24.564-99.28a6.438 6.438 0 01-3.261 8.484c-3.241 1.438-7.019-.025-8.464-3.261-1.445-3.237.025-7.039 3.262-8.483a6.416 6.416 0 018.463 3.26zM33.22 102.94l13.83-6.15c2.952-1.311 4.294-4.769 2.972-7.72l-2.848-6.44H58.36v50.362h-22.5a79.158 79.158 0 01-3.014-21.672c0-2.869.155-5.697.452-8.483l-.08.103zm60.687-4.892v-14.86h26.629c1.376 0 9.722 1.59 9.722 7.822 0 5.18-6.399 7.038-11.663 7.038h-24.77.082zm96.811 13.375c0 1.973-.072 3.922-.216 5.862h-8.113c-.811 0-1.137.532-1.137 1.327v3.715c0 8.752-4.934 10.671-9.268 11.146-4.129.464-8.691-1.726-9.248-4.252-2.436-13.684-6.482-16.595-12.881-21.672 7.948-5.036 16.204-12.487 16.204-22.498 0-10.753-7.369-17.523-12.385-20.847-7.059-4.644-14.862-5.572-16.968-5.572H52.899c11.374-12.673 26.835-21.673 44.174-24.975l9.887 10.361a5.849 5.849 0 008.278.19l11.064-10.568c23.119 4.314 42.729 18.721 54.082 38.598l-7.576 17.09c-1.306 2.951.027 6.419 2.973 7.72l14.573 6.48c.255 2.607.383 5.224.384 7.843l-.021.052zM106.912 24.94a6.398 6.398 0 019.062.209 6.437 6.437 0 01-.213 9.082 6.396 6.396 0 01-9.062-.21 6.436 6.436 0 01.213-9.083v.002zm75.137 60.476a6.402 6.402 0 018.463-3.26 6.425 6.425 0 013.261 8.482 6.402 6.402 0 01-8.463 3.261 6.425 6.425 0 01-3.261-8.483z",
        },
      },
    ],
  },
  kotlin: {
    viewBox: "0 0 256 256",
    nodes: [
      {
        tag: "defs",
        attrs: {},
        children: [
          {
            tag: "linearGradient",
            attrs: { x1: "99.991%", y1: "-.011%", x2: ".01%", y2: "100.01%", id: "a" },
            children: [
              { tag: "stop", attrs: { "stop-color": "#E44857", offset: ".344%" } },
              { tag: "stop", attrs: { "stop-color": "#C711E1", offset: "46.89%" } },
              { tag: "stop", attrs: { "stop-color": "#7F52FF", offset: "100%" } },
            ],
          },
        ],
      },
      { tag: "path", attrs: { fill: "url(#a)", d: "M256 256H0V0h256L128 127.949z" } },
    ],
  },
  graphql: {
    viewBox: "0 0 100 100",
    nodes: [
      {
        tag: "g",
        attrs: { fill: "#f6009b" },
        children: [
          {
            tag: "path",
            attrs: {
              "fill-rule": "evenodd",
              "clip-rule": "evenodd",
              d: "M50 6.90308L87.323 28.4515V71.5484L50 93.0968L12.677 71.5484V28.4515L50 6.90308ZM16.8647 30.8693V62.5251L44.2795 15.0414L16.8647 30.8693ZM50 13.5086L18.3975 68.2457H81.6025L50 13.5086ZM77.4148 72.4334H22.5852L50 88.2613L77.4148 72.4334ZM83.1353 62.5251L55.7205 15.0414L83.1353 30.8693V62.5251Z",
            },
          },
          { tag: "circle", attrs: { cx: "50", cy: "9.3209", r: "8.82" } },
          { tag: "circle", attrs: { cx: "85.2292", cy: "29.6605", r: "8.82" } },
          { tag: "circle", attrs: { cx: "85.2292", cy: "70.3396", r: "8.82" } },
          { tag: "circle", attrs: { cx: "50", cy: "90.6791", r: "8.82" } },
          { tag: "circle", attrs: { cx: "14.7659", cy: "70.3396", r: "8.82" } },
          { tag: "circle", attrs: { cx: "14.7659", cy: "29.6605", r: "8.82" } },
        ],
      },
    ],
  },
  markdown: {
    viewBox: "0 0 208 128",
    nodes: [
      {
        tag: "g",
        attrs: { fill: "currentColor" },
        children: [
          {
            tag: "path",
            attrs: {
              "fill-rule": "evenodd",
              d: "M15 10a5 5 0 0 0-5 5v98a5 5 0 0 0 5 5h178a5 5 0 0 0 5-5V15a5 5 0 0 0-5-5zM0 15A15 15 0 0 1 15 0h178a15 15 0 0 1 15 15v98a15 15 0 0 1-15 15H15a15 15 0 0 1-15-15z",
              "clip-rule": "evenodd",
            },
          },
          {
            tag: "path",
            attrs: {
              d: "M30 98V30h20l20 25 20-25h20v68H90V59L70 84 50 59v39zm125 0-30-33h20V30h20v35h20z",
            },
          },
        ],
      },
    ],
  },
  xml: {
    viewBox: "0 0 452 520",
    nodes: [
      { tag: "path", attrs: { fill: "#e34f26", d: "M41 460L0 0h451l-41 460-185 52" } },
      { tag: "path", attrs: { fill: "#ef652a", d: "M226 472l149-41 35-394H226" } },
      {
        tag: "path",
        attrs: {
          fill: "#ecedee",
          d: "M226 208h-75l-5-58h80V94H84l15 171h127zm0 147l-64-17-4-45h-56l7 89 117 32z",
        },
      },
      {
        tag: "path",
        attrs: {
          fill: "#fff",
          d: "M226 265h69l-7 73-62 17v59l115-32 16-174H226zm0-171v56h136l5-56z",
        },
      },
    ],
  },
  json: {
    viewBox: "0 0 160 160",
    nodes: [
      {
        tag: "g",
        attrs: { "fill-rule": "evenodd", color: "#000" },
        children: [
          {
            tag: "path",
            attrs: {
              fill: "currentColor",
              d: "M79.865 119.1c35.398 48.255 70.04-13.469 69.989-50.587C149.794 24.627 105.313.099 79.836.099 38.944.099 0 33.895 0 80.135 0 131.531 44.64 160 79.836 160c-7.965-1.147-34.506-6.834-34.863-67.967-.24-41.347 13.488-57.866 34.805-50.599.477.177 23.514 9.265 23.514 38.951 0 29.56-23.427 38.715-23.427 38.715z",
            },
          },
          {
            tag: "path",
            attrs: {
              fill: "currentColor",
              d: "M79.823 41.401C56.433 33.339 27.78 52.617 27.78 91.23c0 63.048 46.721 68.77 52.384 68.77C121.056 160 160 126.204 160 79.964 160 28.568 115.36.099 80.164.099c9.748-1.35 52.541 10.55 52.541 69.037 0 38.141-31.953 58.905-52.735 50.033-.477-.177-23.514-9.264-23.514-38.951 0-29.56 23.367-38.818 23.367-38.818z",
            },
          },
        ],
      },
    ],
  },
  bash: {
    viewBox: "0 0 32 32",
    nodes: [
      {
        tag: "path",
        attrs: {
          fill: "currentColor",
          "fill-rule": "evenodd",
          d: "M28.057 6.53 17.952.532a3.8 3.8 0 0 0-3.88 0L3.965 6.53A4.03 4.03 0 0 0 2 10.002v11.996a4.03 4.03 0 0 0 1.948 3.472l10.105 5.998a3.8 3.8 0 0 0 3.88 0L28.04 25.47a4.03 4.03 0 0 0 1.948-3.472V10.002a4.03 4.03 0 0 0-1.93-3.472zM20.23 25.262v.86a.318.318 0 0 1-.148.265l-.512.293c-.08.042-.148 0-.148-.113v-.847a1.66 1.66 0 0 1-1.164.113c-.062-.042-.086-.122-.056-.2l.183-.78a.322.322 0 0 1 .102-.17.18.18 0 0 1 .05-.035.11.11 0 0 1 .08 0 1.41 1.41 0 0 0 1.059-.134 1.41 1.41 0 0 0 .79-1.21c0-.438-.24-.62-.82-.625-.734 0-1.4-.14-1.43-1.224a3.137 3.137 0 0 1 1.186-2.4v-.872a.34.34 0 0 1 .148-.268l.494-.314c.08-.042.148 0 .148.116v.872a1.61 1.61 0 0 1 .967-.116c.07.04.098.128.064.2l-.173.773a.325.325 0 0 1-.138.195c-.02.012-.05.008-.074 0a1.28 1.28 0 0 0-.931.152 1.17 1.17 0 0 0-.706 1.037c0 .395.208.515.907.53.935 0 1.337.423 1.348 1.362a3.346 3.346 0 0 1-1.228 2.53zm5.293-1.45a.201.201 0 0 1-.078.194L22.9 25.558c-.024.02-.06.023-.087.007s-.04-.05-.033-.08v-.66a.184.184 0 0 1 .116-.162l2.516-1.507c.024-.02.06-.023.087-.007s.04.05.033.08v.582zM27.288 9.06l-9.562 5.906c-1.193.706-2.07 1.478-2.07 2.914v11.778c0 .86.353 1.4.882 1.58a3.14 3.14 0 0 1-.53.053 3.13 3.13 0 0 1-1.595-.441L4.308 24.853A3.3 3.3 0 0 1 2.706 22V10.002a3.304 3.304 0 0 1 1.602-2.858l10.105-5.998c.98-.58 2.196-.58 3.176 0l10.105 5.998c.833.504 1.4 1.35 1.552 2.3-.328-.713-1.083-.9-1.962-.395h.003z",
        },
      },
    ],
  },
};

const GLYPH_ATTRS = {
  fill: "none",
  stroke: "currentColor",
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
  "stroke-width": "1.5",
} as const;

/** Blode `CodeIcon`: a language the reader has no logo for. */
export const GENERIC_CODE_ICON: LanguageIcon = {
  viewBox: "0 0 24 24",
  nodes: [
    {
      tag: "path",
      attrs: {
        ...GLYPH_ATTRS,
        d: "m10 9.5-1.7929 1.7929c-.3905.3905-.3905 1.0237 0 1.4142L10 14.5m4-5 1.7929 1.7929c.3905.3905.3905 1.0237 0 1.4142L14 14.5M7 20h10c1.6569 0 3-1.3431 3-3V7c0-1.6569-1.3431-3-3-3H7C5.3431 4 4 5.3431 4 7v10c0 1.6569 1.3431 3 3 3",
      },
    },
  ],
};

/** Blode `FileTextIcon`: unlabeled prose. */
export const PLAIN_TEXT_ICON: LanguageIcon = {
  viewBox: "0 0 24 24",
  nodes: [
    {
      tag: "path",
      attrs: {
        ...GLYPH_ATTRS,
        d: "M13 3.5V7c0 1.1046.8954 2 2 2h3.5M9 13h3m-3 4h6.5M8 3h4.1716a2 2 0 0 1 1.4142.5858l4.8284 4.8284c.3751.375.5858.8838.5858 1.4142V18c0 1.6569-1.3431 3-3 3H8c-1.6569 0-3-1.3431-3-3V6c0-1.6569 1.3431-3 3-3Z",
      },
    },
  ],
};

/** Own keys only: the language id comes from a publisher-written hint. */
export function resolveLanguageIcon(language: string | undefined): LanguageIcon {
  if (language === "plaintext") {
    return PLAIN_TEXT_ICON;
  }
  return language && Object.hasOwn(LANGUAGE_ICONS, language)
    ? (LANGUAGE_ICONS[language] ?? GENERIC_CODE_ICON)
    : GENERIC_CODE_ICON;
}

let instanceCount = 0;

/** Gradient ids are document-global, so every drawn logo gets its own prefix. */
function scopeId(value: string, prefix: string): string {
  return value.replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`);
}

function buildNode(node: IconNode, prefix: string): SVGElement {
  const el = document.createElementNS(SVG_NS, node.tag);
  for (const [name, value] of Object.entries(node.attrs)) {
    el.setAttribute(name, name === "id" ? prefix + value : scopeId(value, prefix));
  }
  for (const child of node.children ?? []) {
    el.appendChild(buildNode(child, prefix));
  }
  return el;
}

/** The logo is decorative: the header group's `aria-label` already names the language. */
export function createLanguageIconElement(icon: LanguageIcon): SVGSVGElement {
  const prefix = `reader-lang-${++instanceCount}-`;
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", icon.viewBox);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("class", "reader-code-lang-icon");
  for (const node of icon.nodes) {
    svg.appendChild(buildNode(node, prefix));
  }
  return svg;
}
