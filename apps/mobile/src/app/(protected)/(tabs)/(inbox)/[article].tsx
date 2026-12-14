import { useLocalSearchParams } from "@lib/navigation";
import { ReaderScreen } from "@/features/reader/views/reader";

export default function ArticleRoute() {
  const { article } = useLocalSearchParams<{ article: string }>();
  return <ReaderScreen articleId={article} />;
}
