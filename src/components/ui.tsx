import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentProps, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Screen({ title, children, back }: { title: string; children?: ReactNode; back?: () => void }) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={[
      styles.screen, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg },
    ]}>
      <View style={styles.brand}>
        {back ? <Pressable accessibilityLabel="Go back" accessibilityRole="button" hitSlop={10} onPress={back}>
          <Ionicons name="arrow-back" size={24} color={colors.accent} />
        </Pressable> : <Ionicons name="flash" size={19} color={colors.accent} />}
        <Text style={[styles.wordmark, { color: colors.text }]}>FitPilot</Text>
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{title}</Text>
      {children}
    </ScrollView>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const { colors } = useAppTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</View>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  const { colors } = useAppTheme();
  return <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{children}</Text>;
}

export function Body({ children, error = false }: { children: ReactNode; error?: boolean }) {
  const { colors } = useAppTheme();
  return (
    <Text accessibilityLiveRegion={error ? 'polite' : undefined}
      style={[styles.body, { color: error ? colors.danger : colors.muted }]}>
      {children}
    </Text>
  );
}

export function Action({ label, onPress, disabled = false }: {
  label: string; onPress: () => void; disabled?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
      onPress={onPress} style={({ pressed }) => [
        styles.action, { backgroundColor: colors.accent, opacity: disabled || pressed ? 0.65 : 1 },
      ]}>
      <Text style={[styles.actionLabel, { color: colors.onAccent }]}>{label}</Text>
    </Pressable>
  );
}

export function EmptyScreen({ title, icon, heading, description }: {
  title: string; icon: IconName; heading: string; description: string;
}) {
  const { colors } = useAppTheme();
  return (
    <Screen title={title}>
      <Card>
        <Ionicons name={icon} color={colors.accent} size={30} />
        <SectionTitle>{heading}</SectionTitle>
        <Body>{description}</Body>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { alignSelf: 'center', width: '100%', maxWidth: 580, padding: spacing.lg, gap: spacing.md },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  wordmark: { fontSize: 18, fontWeight: '800' },
  title: { fontSize: 38, fontWeight: '800', letterSpacing: -1.2, marginBottom: spacing.xs },
  sectionTitle: { fontSize: 20, fontWeight: '700' },
  card: { padding: spacing.lg, gap: spacing.sm, borderRadius: 24, borderWidth: 1 },
  body: { fontSize: 16, lineHeight: 23 },
  action: { minHeight: 48, borderRadius: 14, padding: 12, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 15, fontWeight: '800', textAlign: 'center' },
});
