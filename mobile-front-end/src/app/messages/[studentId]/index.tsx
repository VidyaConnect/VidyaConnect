import { useLocalSearchParams } from "expo-router";
import { ChatThreadScreen } from "../../../features/communication/components/ChatThreadScreen";

export default function MessageThreadRoute() {
  const { studentId } = useLocalSearchParams<{ studentId: string }>();
  return studentId ? <ChatThreadScreen studentId={studentId} /> : null;
}