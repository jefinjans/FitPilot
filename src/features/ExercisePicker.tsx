import { useState } from 'react';
import { FlatList, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip, Field, Row } from '@/components/forms';
import { Body, SectionTitle } from '@/components/ui';
import { catalog } from '@/domain/catalog';
import type { Exercise } from '@/domain/model';
import { useAppTheme } from '@/theme/ThemeProvider';

export function ExercisePicker({ title, onClose, onSelect, options = catalog, excluded }: {
  title: string; onClose: () => void; onSelect: (exercise: Exercise) => void; options?: Exercise[]; excluded?: ReadonlySet<string>;
}) {
  const { colors } = useAppTheme();
  const [query, setQuery] = useState('');
  const matches = options.filter((exercise) => !excluded?.has(exercise.id) && `${exercise.name} ${exercise.category} ${exercise.muscles}`
    .toLowerCase().includes(query.trim().toLowerCase()));

  return <Modal visible onRequestClose={onClose} animationType="slide" presentationStyle="pageSheet">
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: 20, gap: 12 }}>
      <Row><SectionTitle>{title}</SectionTitle><Chip label="Close" onPress={onClose} /></Row>
      <Field label="Search exercises" value={query} onChangeText={setQuery} />
      <FlatList data={matches} keyboardShouldPersistTaps="handled" keyExtractor={(item) => item.id}
        ListEmptyComponent={<Body>No matching exercises.</Body>}
        renderItem={({ item }) => <Pressable accessibilityRole="button" onPress={() => onSelect(item)}
          style={{ minHeight: 56, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border }}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{item.name}</Text>
          <View><Body>{item.category} · {item.gear.join(', ') || 'Bodyweight'}</Body></View>
        </Pressable>} />
    </SafeAreaView>
  </Modal>;
}
