import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { ChakraPetch_500Medium, ChakraPetch_600SemiBold, ChakraPetch_700Bold } from '@expo-google-fonts/chakra-petch';
import { useEffect } from 'react';
import mobileAds, { MaxAdContentRating } from 'react-native-google-mobile-ads';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ ChakraPetch_500Medium, ChakraPetch_600SemiBold, ChakraPetch_700Bold });

  useEffect(() => {
    // הגדרת תצורה גלובלית המותאמת לילדים ולחוקי COPPA
    mobileAds()
      .setRequestConfiguration({
        maxAdContentRating: MaxAdContentRating.G,
        tagForChildDirectedTreatment: true,
        tagForUnderAgeOfConsent: true,
      })
      .then(() => {
        mobileAds()
          .initialize()
          .then(adapterStatuses => {
            console.log('AdMob SDK Initialized for Children (COPPA Compliant)');
          });
      });
  }, []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <>
      <StatusBar style="light" />
      {/* הוספת contentStyle עם רקע שחור שמונעת מהחלון הלבן של המכשיר לבצבץ */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#050505' } }} />
    </>
  );
}