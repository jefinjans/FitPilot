import { useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const { colors } = useAppTheme();
  return <View style={{ gap: spacing.xs }}>
    <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    <TextInput accessibilityLabel={label} {...props} placeholderTextColor={colors.muted}
      style={[styles.field, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
        props.multiline && styles.multiline]} />
  </View>;
}

export function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

export function Chip({ label, active = false, onPress, disabled = false }: {
  label: string; active?: boolean; onPress: () => void; disabled?: boolean;
}) {
  const { colors } = useAppTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active, disabled }} disabled={disabled}
    onPress={onPress} style={[styles.chip, { borderColor: active ? colors.accent : colors.border,
      backgroundColor: active ? colors.accent : colors.background }]}>
    <Text style={[styles.label, { color: active ? colors.onAccent : colors.text }]}>{label}</Text>
  </Pressable>;
}

export function Choice<T extends string>({ choices, selected, onChange }: {
  choices: readonly T[]; selected: T; onChange: (choice: T) => void;
}) {
  return <Row>{choices.map((option) => <Chip key={option} label={option}
    active={selected === option} onPress={() => onChange(option)} />)}</Row>;
}

export function MultiChoice<T extends string>({ choices, selected, onChange }: {
  choices: readonly T[]; selected: readonly string[]; onChange: (choices: string[]) => void;
}) {
  return <Row>{choices.map((option) => <Chip key={option} label={option} active={selected.includes(option)}
    onPress={() => onChange(selected.includes(option) ? selected.filter((value) => value !== option) : [...selected, option])} />)}</Row>;
}

export function useTask() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(task: () => Promise<unknown>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try { await task(); } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  return { busy, error, run };
}

const styles = StyleSheet.create({
  label: { fontSize: 15, fontWeight: '600' },
  field: { fontSize: 16, minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  multiline: { minHeight: 86, textAlignVertical: 'top' },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  chip: { minHeight: 44, borderRadius: 16, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center' },
});
