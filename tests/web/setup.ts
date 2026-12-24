// jsdom has no Web Animations, layout observers, or media queries; Torph (TextMorph) reads them when it
// attaches.
// Tests that assert on animation behaviour install their own spies over these.
if (typeof Element !== "undefined") {
  Element.prototype.getAnimations ??= () => [];
  // Torph 0.2 settles its morphs through the document's animations.
  Document.prototype.getAnimations ??= () => [];
  Element.prototype.animate ??= (() => ({
    cancel() {},
    finished: Promise.resolve(),
    onfinish: null,
  })) as unknown as Element["animate"];
}

// Torph 0.2 measures glyph boxes with a Range, which jsdom leaves without layout methods.
if (typeof Range !== "undefined") {
  Range.prototype.getBoundingClientRect ??= () => new DOMRect();
  Range.prototype.getClientRects ??= () =>
    ({
      length: 0,
      item: () => null,
      [Symbol.iterator]: [][Symbol.iterator],
    }) as unknown as DOMRectList;
}

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

if (typeof window !== "undefined") {
  window.matchMedia ??= (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
