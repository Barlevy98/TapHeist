import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { ChakraPetch_500Medium, ChakraPetch_600SemiBold, ChakraPetch_700Bold } from '@expo-google-fonts/chakra-petch';
import { useEffect } from 'react';
import { prepareAds } from '../ads';
import { prepareSound } from '../sound';
import { prepareGameCenter } from '../gameCenter';
import { countSession } from '../reviewPrompt';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ ChakraPetch_500Medium, ChakraPetch_600SemiBold, ChakraPetch_700Bold });

  useEffect(() => { prepareAds(); prepareSound(); countSession().catch(() => {}); prepareGameCenter().catch(() => {}); }, []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <>
      <StatusBar style="light" />
      {/* הוספת contentStyle עם רקע שחור שמונעת מהחלון הלבן של המכשיר לבצבץ */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#050505' } }} />
    </>
  );
}