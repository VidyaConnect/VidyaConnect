import { useLocalSearchParams } from "expo-router";
import { CommunityChatScreen } from "../../../features/communication/components/CommunityChatScreen";

export default function CommunityChatRoute() {
  const { classId } = useLocalSearchParams<{ classId: string }>();
  return classId ? <CommunityChatScreen classId={classId} /> : null;
}
