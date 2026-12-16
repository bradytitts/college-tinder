import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, SafeAreaView, Text, View } from 'react-native';
import { modeFor } from './src/lib/season';
import { StoreProvider, useStore } from './src/lib/store';
import Campus from './src/screens/Campus';
import Matches from './src/screens/Matches';
import Me from './src/screens/Me';
import Onboarding from './src/screens/Onboarding';
import Paywall from './src/screens/Paywall';
import School from './src/screens/School';
import Swipe from './src/screens/Swipe';
import { C } from './src/ui';

type Tab = 'home' | 'matches' | 'school' | 'me';

function Main() {
  const store = useStore();
  const [tab, setTab] = useState<Tab>('home');
  const [paywall, setPaywall] = useState(false);
  const [openChat, setOpenChat] = useState<string | null>(null);

  if (!store.loaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator color={C.brand} />
      </View>
    );
  }
  if (!store.me) return <Onboarding />;

  const mode = store.modeOverride ?? modeFor(store.me.term);
  const openPaywall = () => setPaywall(true);
  const tabs: { id: Tab; icon: string; label: string }[] = [
    mode === 'housing' ? { id: 'home', icon: '🔥', label: 'Find' } : { id: 'home', icon: '🎉', label: 'Hangouts' },
    { id: 'matches', icon: '💬', label: 'Matches' },
    { id: 'school', icon: '🏫', label: 'Housing' },
    { id: 'me', icon: '👤', label: 'Me' },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? 32 : 0 }}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ fontSize: 24, fontWeight: '900', color: C.brand, flex: 1 }}>roomie</Text>
        <Text style={{ fontSize: 12, color: C.sub }}>{mode === 'housing' ? '🏠 Housing mode' : '🎉 Campus mode'}</Text>
      </View>

      <View style={{ flex: 1 }}>
        {tab === 'home' &&
          (mode === 'housing' ? (
            <Swipe
              openPaywall={openPaywall}
              openMatch={(id) => {
                setOpenChat(id);
                setTab('matches');
              }}
            />
          ) : (
            <Campus />
          ))}
        {tab === 'matches' && <Matches openId={openChat} setOpenId={setOpenChat} openPaywall={openPaywall} />}
        {tab === 'school' && <School />}
        {tab === 'me' && <Me openPaywall={openPaywall} />}
      </View>

      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingBottom: Platform.OS === 'ios' ? 0 : 8 }}>
        {tabs.map((t) => (
          <Pressable key={t.id} onPress={() => setTab(t.id)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }} accessibilityRole="tab">
            <Text style={{ fontSize: 20 }}>{t.icon}</Text>
            <Text style={{ fontSize: 11, color: tab === t.id ? C.brand : C.sub, fontWeight: tab === t.id ? '700' : '400' }}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
      <Paywall visible={paywall} onClose={() => setPaywall(false)} />
      <StatusBar style="dark" />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Main />
    </StoreProvider>
  );
}
