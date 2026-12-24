import { FONT_SIZES } from "@/theme/fonts";

const FONT_SIZE_PX = FONT_SIZES.body;

function getTypography() {
  const readableFontSizePx = FONT_SIZE_PX + 2;
  const titleFontSizePx = Math.max(17, readableFontSizePx);
  const titleLineHeightPx = titleFontSizePx + 7;
  const summaryFontSizePx = Math.max(14, Math.round(readableFontSizePx * 0.92));
  const summaryLineHeightPx = Math.round(summaryFontSizePx * 1.5);
  const summaryMaxLines = 3;
  const metaFontSizePx = Math.max(13, Math.round(readableFontSizePx * 0.78));

  // A card's title sits on an image, so it is set large and bold with tight leading.
  const cardTitleFontSizePx = titleFontSizePx + 8;
  const cardTitleLineHeightPx = cardTitleFontSizePx + 4;
  // A row with no image has only its words to carry it, so they are set larger.
  const plainTitleFontSizePx = titleFontSizePx + 3;
  const plainTitleLineHeightPx = plainTitleFontSizePx + 6;

  return {
    cardTitleFontSizePx,
    cardTitleLineHeightPx,
    plainTitleFontSizePx,
    plainTitleLineHeightPx,
    titleFontSizePx,
    titleLineHeightPx,
    summaryFontSizePx,
    summaryLineHeightPx,
    summaryMaxLines,
    metaFontSizePx,
  };
}

export const feedItemTypography = getTypography();

/** Side of the icons in a feed item's action row (save, more). */
export const ACTION_ICON_SIZE = 20;
/** Side of a row's trailing thumbnail, its corner radius, and the gap between it and the text. */
export const THUMB_SIZE = 80;
export const THUMB_RADIUS = 16;
export const THUMB_GAP = 16;
/**
 * A feature card is portrait, 4:5, so its image carries the screen the way an App Store story
 * card does, and its corners are the large, continuous 28 that marks it as a container.
 */
export const CARD_ASPECT_RATIO = 4 / 5;
export const CARD_RADIUS = 28;
/** Inset of a card's text and band from its edges. */
export const CARD_PADDING = 16;
/** Height of the band along a card's bottom: the source on the left, the actions on the right. */
export const CARD_BAND_HEIGHT = 64;
/** Horizontal inset of every row and card. */
export const ROW_INSET = 20;
