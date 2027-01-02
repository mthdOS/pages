"use client";

import {
  CircleCheckFilledIcon,
  CornerDownLeftIcon,
  PlusCircleFilledIcon,
  RssIcon,
} from "@pages/ui/icons/blode";
import { useRef } from "react";
import {
  AnimatePresence,
  LazyMotion,
  domAnimation,
  m,
  useReducedMotion,
  springTransition,
} from "@mthd/compose/lib/motion";
import {
  Command,
  CommandEmpty,
  CommandFooter,
  CommandItem,
  CommandList,
  CommandSearch,
} from "@mthd/compose/command";
import { Button } from "@mthd/compose/button";
import { Kbd } from "@mthd/compose/kbd";
import { ScrollAreaPrimitive, ScrollBar } from "@mthd/compose/scroll-area";
import { useFeedback } from "@mthd/compose/hooks/use-feedback";
import { FeedFavicon } from "@modules/feeds/components/favicon";
import type { DiscoverFeedResult } from "@modules/feeds/lib/api";

export const DISCOVER_RESULTS_UI_CAP = 200;
type FollowFeedHandler = (item: DiscoverFeedResult, anchor?: HTMLElement | null) => void;
const FOLLOW_ACTION_ICON_TRANSITION = springTransition("emphasized");
const FOLLOW_ACTION_ICON_STATE = {
  opacity: 1,
  scale: 1,
  filter: "blur(0px)",
};
const FOLLOW_ACTION_ICON_HIDDEN_STATE = {
  opacity: 0,
  scale: 0.25,
  filter: "blur(4px)",
};

export type FollowSourcesCommandState =
  | { kind: "idle" }
  | { kind: "opml" }
  | {
      kind: "search";
      results: DiscoverFeedResult[];
      resultsCount: number;
      showEmpty: boolean;
      showLoading: boolean;
      truncated: boolean;
    };

export function FollowSourcesCommand({
  isPendingFollow,
  opmlImportUrl,
  pendingOpmlImportUrl,
  query,
  state,
  onFollowFeed,
  onQueryChange,
  onStartOpmlImport,
}: {
  isPendingFollow: (item: DiscoverFeedResult) => boolean;
  opmlImportUrl: string | null;
  pendingOpmlImportUrl: string | null;
  query: string;
  state: FollowSourcesCommandState;
  onFollowFeed: FollowFeedHandler;
  onQueryChange: (query: string) => void;
  onStartOpmlImport: (url: string) => void;
}) {
  return (
    <Command
      className="data-has-results-panel:h-[min(34rem,calc(100vh-8rem))]"
      data-has-search-query={state.kind === "idle" ? undefined : "true"}
      data-has-results-panel={state.kind === "search" ? "true" : undefined}
      label="Add feed"
      shouldFilter={false}
    >
      <CommandSearch
        placeholder="Search feeds or paste a feed URL"
        value={query}
        onValueChange={onQueryChange}
      >
        {opmlImportUrl ? (
          <Button
            aria-label="Import feeds from OPML"
            disabled={Boolean(pendingOpmlImportUrl)}
            size="sm"
            onClick={() => onStartOpmlImport(opmlImportUrl)}
          >
            Import
            <CornerDownLeftIcon aria-hidden />
          </Button>
        ) : null}
      </CommandSearch>
      <CommandResults isPendingFollow={isPendingFollow} state={state} onFollowFeed={onFollowFeed} />
    </Command>
  );
}

function CommandResults({
  isPendingFollow,
  state,
  onFollowFeed,
}: {
  isPendingFollow: (item: DiscoverFeedResult) => boolean;
  state: FollowSourcesCommandState;
  onFollowFeed: FollowFeedHandler;
}) {
  if (state.kind !== "search") {
    return null;
  }

  return (
    <>
      <ScrollAreaPrimitive.Root className="min-h-0 flex-1 overflow-hidden">
        <ScrollAreaPrimitive.Viewport
          className="h-full overscroll-contain rounded-[inherit] outline-none"
          data-slot="scroll-area-viewport"
        >
          <CommandList className="not-empty:p-0">
            <div className="p-2">
              {state.showEmpty ? (
                <CommandEmpty>
                  No feeds found yet. Try a broader topic or paste a feed URL.
                </CommandEmpty>
              ) : null}
              {state.showLoading ? <CommandLoading /> : null}
              {state.resultsCount > 0 ? (
                <>
                  {state.results.map((item) => (
                    <CommandResultItem
                      key={`${item.id ?? item.url}-${item.url}`}
                      isPendingFollow={isPendingFollow(item)}
                      item={item}
                      onFollowFeed={onFollowFeed}
                    />
                  ))}
                  {state.truncated ? <CommandTruncatedHint /> : null}
                </>
              ) : null}
            </div>
          </CommandList>
        </ScrollAreaPrimitive.Viewport>
        <ScrollBar orientation="vertical" track="none" />
        <ScrollAreaPrimitive.Corner data-slot="scroll-area-corner" />
      </ScrollAreaPrimitive.Root>
      <CommandFooter>
        <span>Search by topic or paste a feed URL to follow it.</span>
        <Kbd className="px-1.5 text-[10px] leading-none">Esc</Kbd>
      </CommandFooter>
    </>
  );
}

function CommandLoading() {
  return (
    <CommandItem disabled value="searching">
      <RssIcon className="size-[1em] shrink-0" />
      <span>Searching feeds</span>
    </CommandItem>
  );
}

function CommandTruncatedHint() {
  return (
    <CommandItem disabled value="discover-truncated-hint">
      <span className="text-muted-foreground text-xs">
        Showing first {DISCOVER_RESULTS_UI_CAP} results, refine your search to narrow matches.
      </span>
    </CommandItem>
  );
}

function CommandResultItem({
  isPendingFollow,
  item,
  onFollowFeed,
}: {
  isPendingFollow: boolean;
  item: DiscoverFeedResult;
  onFollowFeed: FollowFeedHandler;
}) {
  const isSubscribed = item.isSubscribed || isPendingFollow;
  const { isActive: isShowingFollowFeedback, showFeedback } = useFeedback();
  const showFollowedState = isSubscribed || isShowingFollowFeedback;
  const itemRef = useRef<HTMLDivElement | null>(null);
  const actionRef = useRef<HTMLButtonElement | null>(null);
  const followFromAction = () => {
    if (showFollowedState) {
      return;
    }

    showFeedback();
    onFollowFeed(item, actionRef.current ?? itemRef.current);
  };

  return (
    <CommandItem
      ref={itemRef}
      value={`${item.title} ${item.url} ${item.description ?? ""}`}
      onSelect={followFromAction}
    >
      <span className="inline-flex size-9 shrink-0 items-center justify-center">
        <FeedFavicon
          className="inline-flex size-full shrink-0 items-center justify-center overflow-hidden bg-foreground/8 object-cover"
          faviconUrl={item.faviconUrl}
          feedUrl={item.url}
          shape="squircle"
          siteUrl={item.link}
          title={item.title}
        />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground text-sm">{item.title || item.url}</p>
        <p className="truncate text-muted-foreground text-xs">{item.description || item.url}</p>
      </div>
      <button
        ref={actionRef}
        aria-label={showFollowedState ? "Following" : "Add feed"}
        className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground/78 disabled:cursor-default in-data-[selected=true]:text-foreground [&_svg]:block [&_svg]:size-5"
        disabled={showFollowedState}
        tabIndex={-1}
        title={showFollowedState ? "Following" : "Add feed"}
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          followFromAction();
        }}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <FollowActionIcon isFollowing={showFollowedState} />
      </button>
    </CommandItem>
  );
}

function FollowActionIcon({ isFollowing }: { isFollowing: boolean }) {
  const prefersReducedMotion = useReducedMotion();
  const Icon = isFollowing ? CircleCheckFilledIcon : PlusCircleFilledIcon;

  return (
    <LazyMotion features={domAnimation}>
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={isFollowing ? "following" : "add"}
          className="inline-flex items-center justify-center"
          initial={prefersReducedMotion ? false : FOLLOW_ACTION_ICON_HIDDEN_STATE}
          animate={FOLLOW_ACTION_ICON_STATE}
          exit={prefersReducedMotion ? undefined : FOLLOW_ACTION_ICON_HIDDEN_STATE}
          transition={prefersReducedMotion ? { duration: 0 } : FOLLOW_ACTION_ICON_TRANSITION}
        >
          <Icon />
        </m.span>
      </AnimatePresence>
    </LazyMotion>
  );
}
