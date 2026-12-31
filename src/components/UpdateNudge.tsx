import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Updates from 'expo-updates';
import React from 'react';
import { Linking, Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useGetHomeContent } from '@/hooks/api/homecontent';
import { currentRouteName } from '../navigation/navigationRef';

// Server-controlled "naya version install karo" popup for phones still running an
// old store binary. Driven by a home_contents row:
//   section = 'app_update', isActive = true/false (the on/off switch),
//   title   = comma list of runtime versions to nudge (e.g. "1.0.6,1.0.7"),
//   description = the message shown to the student.
// Old binaries are identified by Updates.runtimeVersion, which the OTA cannot
// change — so this reliably targets only phones that need the store update.

const SEEN_KEY = '@update_nudge_last_shown';
const SHOW_GAP_MS = 24 * 60 * 60 * 1000; // at most once a day
const BUSY_ROUTES = new Set(['Payment', 'PayUCheckout', 'TestMCQ']);

const STORE_URL =
  Platform.OS === 'ios'
    ? 'https://apps.apple.com/app/id6758075558'
    : 'https://play.google.com/store/apps/details?id=com.taiyarineetki.educationapp';

export default function UpdateNudge() {
  const { data: homeContent, isSuccess } = useGetHomeContent();
  const [visible, setVisible] = React.useState(false);
  const [message, setMessage] = React.useState('');

  React.useEffect(() => {
    if (!isSuccess || !Array.isArray(homeContent?.data)) return;
    const row = homeContent.data.find(
      (i: any) => i.section === 'app_update' && i.isActive !== false
    );
    if (!row) return;

    const targets = String(row.title || '')
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean);
    const myRuntime = String(Updates.runtimeVersion ?? '');
    if (!targets.includes(myRuntime)) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const last = Number((await AsyncStorage.getItem(SEEN_KEY)) || 0);
        if (Date.now() - last < SHOW_GAP_MS) return;
      } catch {
        // storage unavailable: still show, it is only a frequency cap
      }
      if (cancelled) return;
      const route = currentRouteName();
      if (route && BUSY_ROUTES.has(route)) return; // try again next launch
      setMessage(
        row.description ||
          'App ka naya version aa gaya hai! Behtar experience ke liye abhi update karein.'
      );
      setVisible(true);
      AsyncStorage.setItem(SEEN_KEY, String(Date.now())).catch(() => {});
    }, 4000);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isSuccess, homeContent]);

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => setVisible(false)}>
      <View style={st.backdrop}>
        <View style={st.card}>
          <Text style={st.emoji}>🚀</Text>
          <Text style={st.title}>Naya Update Aaya Hai!</Text>
          <Text style={st.body}>{message}</Text>
          <TouchableOpacity
            style={st.btn}
            activeOpacity={0.85}
            onPress={() => {
              setVisible(false);
              Linking.openURL(STORE_URL).catch(() => {});
            }}
          >
            <Text style={st.btnText}>
              {Platform.OS === 'ios' ? 'App Store se Update karo' : 'Play Store se Update karo'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setVisible(false)} hitSlop={10}>
            <Text style={st.later}>Baad mein</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#F6C228',
  },
  emoji: { fontSize: 44, marginBottom: 8 },
  title: { fontSize: 19, fontWeight: '900', color: '#111', marginBottom: 8, textAlign: 'center' },
  body: { fontSize: 13.5, color: '#4B5563', textAlign: 'center', lineHeight: 20, marginBottom: 18 },
  btn: {
    backgroundColor: '#92400E',
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 20,
    width: '100%',
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontSize: 14.5, fontWeight: '800' },
  later: { color: '#9CA3AF', fontSize: 13, fontWeight: '600', marginTop: 14 },
});
