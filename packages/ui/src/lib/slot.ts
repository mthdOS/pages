/**
 * The attribute an Effect view puts on the node a React slot renders into:
 * `h.span.attr(SLOT_ATTRIBUTE, "children")`. Leave that node without Effect children. The bridge
 * (`slots` in `lib/toggle.ts`) portals React content into it.
 */
export const SLOT_ATTRIBUTE = "data-bridge-slot";
