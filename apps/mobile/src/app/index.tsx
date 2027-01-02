import { InitScreen } from "@features/auth/views/init";
import type { NativeAuthImages } from "@features/auth/native";
export default function IndexScreen({ images }: { images: NativeAuthImages }) {
  return <InitScreen images={images} />;
}
