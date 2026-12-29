import { Stack, useLocalSearchParams } from "@lib/navigation";
import { FolderScreen } from "@features/feeds/views/folder";
export default function FolderRoute() {
  const { folder } = useLocalSearchParams<{ folder: string }>();
  return (
    <>
      <Stack.Screen
        options={{ headerBackButtonDisplayMode: "minimal", headerShadowVisible: false }}
      />
      <FolderScreen folderId={folder} />
    </>
  );
}
