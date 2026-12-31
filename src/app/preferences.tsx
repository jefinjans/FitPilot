import { useRouter } from 'expo-router';

import { ProfileForm } from '@/features/ProfileForm';

export default function PreferencesScreen() {
  const router = useRouter();
  function close() { if (router.canGoBack()) router.back(); else router.replace('/profile'); }
  return <ProfileForm onDone={close} onBack={close} />;
}
