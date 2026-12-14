// List data source/recycling/refresh API: https://nitro-ui.com/docs/components/list
// Scroll events are the app-owned native observer: stock List has no onScroll/ref prop.
import {
  List as NativeList,
  View,
  createListDataSource,
  useSafeAreaInsets,
  type ListItem,
  type ListRenderers,
  type ViewRef,
} from "nitro-ui-renderer";
import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { nativePlatform } from "@lib/platform";
import { useWindowDimensions } from "@hooks/use-window";
import { router } from "@lib/navigation";
import { COMPACT_NAV_HEIGHT } from "@ui/header";
import type { ScrollState } from "@ui/header/scroll";
import type { InboxFilter } from "../model";
import { getTabBarOcclusionHeight } from "@ui/tabs/styles";
import { useTabBarMinimizeScroll } from "@ui/tabs/use-minimize";
import { type ArticleScope, useArticles } from "@features/inbox/hooks/use-articles";
import type { ArticleListItemDto } from "@pages/reader/schemas/article";
import { useArticleRowActions } from "@features/inbox/hooks/use-actions";
import { useEmptyPage } from "@features/inbox/hooks/use-empty";
import { usePullToRefresh } from "@features/inbox/hooks/use-refresh";
import { prefetchReaderArticle } from "@features/articles/lib/requests";
import { planRows } from "../lib/plan";
import { Card } from "./card";
import { Plain } from "./plain";
import { Row } from "./row";
import { ESTIMATED_ROW_SIZE, ListSkeleton } from "./skeleton";
const NEAR_END_THRESHOLD = 0.5;
/** Phones this narrow show the continue-reading badge at its small size. */
const COMPACT_WIDTH = 360;
const openArticle = (article: ArticleListItemDto) =>
  router.push({
    pathname: "/(protected)/(tabs)/(inbox)/[article]",
    params: { article: article.id },
  });
const prefetchArticle = (article: ArticleListItemDto) => prefetchReaderArticle(article.id);
const sameArticle = (a: { data: ArticleRow }, b: { data: ArticleRow }) =>
  a.data.article === b.data.article && a.data.separated === b.data.separated;
type ArticleRow = { article: ArticleListItemDto; separated: boolean };
type Rows = {
  /** A feature card: an article with an image, every few rows. */
  card: ArticleRow;
  /** An article with an image: text with a trailing thumbnail. */
  row: ArticleRow;
  /** An article without one, set as text. */
  plain: ArticleRow;
  header: ReactElement;
  empty: ReactElement;
};
type ListProps = {
  ListEmptyComponent: ReactElement;
  ListHeaderComponent?: ReactElement | null;
  filter: InboxFilter;
  scope: ArticleScope;
  scrollY: ScrollState;
  topContentInset?: number;
};
export function List({
  ListEmptyComponent,
  ListHeaderComponent,
  filter,
  scope,
  scrollY,
  topContentInset = 0,
}: ListProps) {
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const compact = width <= COMPACT_WIDTH;
  const bottom = getTabBarOcclusionHeight(insets);
  const headerHeight = insets.top + COMPACT_NAV_HEIGHT;
  const contentTopInset = Math.max(0, topContentInset - headerHeight);
  const emptyMinimumHeight = Math.max(0, height - headerHeight - contentTopInset - bottom);
  const {
    items,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
    isError,
    pageCount,
  } = useArticles(scope);
  const pullToRefresh = usePullToRefresh(refetch);
  const visibleItems = useMemo(
    () =>
      filter === "unread"
        ? items.filter((item) => !item.isRead)
        : filter === "saved"
          ? items.filter((item) => item.isSaved)
          : items,
    [items, filter],
  );
  const onAction = useArticleRowActions(visibleItems);
  const onScroll = useTabBarMinimizeScroll(scrollY);
  const host = useRef<ViewRef | null>(null);
  const pendingPage = useRef(false);
  const source = useMemo(
    () =>
      createListDataSource<Rows>({
        isContentEqualByType: {
          card: sameArticle,
          row: sameArticle,
          plain: sameArticle,
          header: (a, b) => a.data === b.data,
          empty: (a, b) => a.data === b.data,
        },
      }),
    [],
  );
  useEmptyPage(visibleItems.length, {
    hasNextPage,
    isLoading,
    isFetchingNextPage,
    isRefetching,
    isError,
    pageCount,
    fetchNextPage,
  });
  useEffect(() => {
    const rows: ListItem<Rows>[] = [];
    if (ListHeaderComponent)
      rows.push({ type: "header", key: "header", data: ListHeaderComponent });
    if (visibleItems.length === 0)
      rows.push({
        type: "empty",
        key: "empty",
        // The height belongs to this row's data, so resizing never rebinds the article rows.
        data: <View layout={{ minHeight: emptyMinimumHeight }}>{ListEmptyComponent}</View>,
      });
    else
      for (const planned of planRows(visibleItems))
        rows.push({
          type: planned.type,
          key: planned.key,
          data: { article: planned.article, separated: planned.separated },
        });
    source.replaceData(rows);
  }, [source, visibleItems, ListHeaderComponent, ListEmptyComponent, emptyMinimumHeight]);
  useEffect(() => {
    if (isLoading || !host.current) return;
    nativePlatform.configureScroll(host.current, {
      insetAdjustment: "never",
      indicatorInsets: { top: 0, bottom },
    });
    const subscription = nativePlatform.observeScroll(host.current, (event) => {
      onScroll(event);
      if (
        event.maxY - event.y <= event.viewportHeight * NEAR_END_THRESHOLD &&
        hasNextPage &&
        !isFetchingNextPage &&
        !isRefetching &&
        !pendingPage.current
      ) {
        pendingPage.current = true;
        void fetchNextPage({ cancelRefetch: false }).finally(() => {
          pendingPage.current = false;
        });
      }
    });
    return () => subscription.remove();
  }, [isLoading, onScroll, hasNextPage, isFetchingNextPage, isRefetching, fetchNextPage, bottom]);
  const renderers = useMemo<ListRenderers<Rows>>(
    () => ({
      header: ({ item }) => item.data,
      empty: ({ item }) => item.data,
      card: ({ item }) => (
        <Card
          item={item.data.article}
          onAction={onAction}
          onPress={openArticle}
          onPressIn={prefetchArticle}
        />
      ),
      row: ({ item }) => (
        <Row
          compact={compact}
          item={item.data.article}
          onAction={onAction}
          onPress={openArticle}
          onPressIn={prefetchArticle}
          separated={item.data.separated}
        />
      ),
      plain: ({ item }) => (
        <Plain
          compact={compact}
          item={item.data.article}
          onAction={onAction}
          onPress={openArticle}
          onPressIn={prefetchArticle}
          separated={item.data.separated}
        />
      ),
    }),
    [compact, onAction],
  );
  if (isLoading)
    return (
      <ListSkeleton
        ListHeaderComponent={ListHeaderComponent}
        tabBarOcclusionHeight={bottom}
        topContentInset={topContentInset}
      />
    );
  return (
    <View ref={host} layout={{ flex: 1, marginTop: headerHeight, overflow: "visible" }}>
      <NativeList
        dataSource={source}
        renderers={renderers}
        estimatedItemSize={ESTIMATED_ROW_SIZE}
        contentPadding={{ top: contentTopInset, bottom }}
        refreshControl={pullToRefresh}
        layout={{ flex: 1, overflow: "visible" }}
      />
    </View>
  );
}
