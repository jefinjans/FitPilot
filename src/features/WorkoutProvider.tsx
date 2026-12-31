import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Action, Body, Card, Screen } from '@/components/ui';
import { loadWorkoutData, type WorkoutData, type WorkoutDatabase } from '@/db/workouts';
import { useAppTheme } from '@/theme/ThemeProvider';

type WorkoutContextValue = {
  data: WorkoutData;
  mutate: <T>(operation: (db: WorkoutDatabase) => Promise<T>) => Promise<T>;
};

const WorkoutContext = createContext<WorkoutContextValue | null>(null);

export function WorkoutProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const { colors } = useAppTheme();
  const [data, setData] = useState<WorkoutData | null>(null);
  const [failed, setFailed] = useState(false);
  const tail = useRef<Promise<unknown>>(Promise.resolve());
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let mounted = true;
    void loadWorkoutData(db).then(
      (loaded) => { if (mounted) setData(loaded); },
      () => { if (mounted) setFailed(true); },
    );
    return () => { mounted = false; };
  }, [attempt, db]);

  function mutate<T>(operation: (connection: WorkoutDatabase) => Promise<T>): Promise<T> {
    const next = tail.current.then(async () => {
      let result!: T;
      await db.withExclusiveTransactionAsync(async (transaction) => { result = await operation(transaction); });
      setData(await loadWorkoutData(db));
      return result;
    });
    tail.current = next.catch(() => undefined);
    return next;
  }

  if (failed) return <Screen title="FitPilot"><Card><Body error>Couldn’t read your workout data.</Body>
    <Action label="Retry" onPress={() => { setFailed(false); setAttempt((value) => value + 1); }} /></Card></Screen>;
  if (!data) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}>
    <ActivityIndicator color={colors.accent} accessibilityLabel="Loading workouts" />
  </View>;
  return <WorkoutContext.Provider value={{ data, mutate }}>{children}</WorkoutContext.Provider>;
}

export function useWorkouts() {
  const value = useContext(WorkoutContext);
  if (!value) throw new Error('Workout data is unavailable.');
  return value;
}
