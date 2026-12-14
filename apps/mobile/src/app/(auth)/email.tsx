import { EmailScreen } from "@features/auth/views/email";
import type { NativeAuthImages } from "@features/auth/native";
export default function EmailRoute({ images }: { images: NativeAuthImages }) {
  return <EmailScreen images={images} />;
}
