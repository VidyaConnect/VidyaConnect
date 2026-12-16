import { useState } from "react";
import { useRouter } from "expo-router";
import { View, StyleSheet, Text, TextInput, ActivityIndicator } from "react-native";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { ScreenContainer } from "../../components/layout/ScreenContainer";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../constants/colors";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in. Check the server and credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.wrapper}>
        <Text style={styles.brand}>VidyaConnect</Text>
        <Text style={styles.title}>Sign in</Text>
        <Text style={styles.subtitle}>Use your VidyaConnect account to continue.</Text>
        <TextInput autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} placeholder="Email address" style={styles.input} />
        <TextInput secureTextEntry value={password} onChangeText={setPassword} placeholder="Password" style={styles.input} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? <ActivityIndicator color={colors.primary} /> : <PrimaryButton label="Sign in" onPress={handleLogin} />}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    padding: 24,
    gap: 14,
    flex: 1,
    justifyContent: "center"
  },
  brand: {
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.6,
    color: colors.primary,
    textTransform: "uppercase"
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.navy
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.textSecondary,
    marginBottom: 8
  },
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, color: colors.text },
  error: { color: "#b91c1c", fontSize: 14 }
});
