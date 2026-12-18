import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, SafeAreaView, Text, View } from 'react-native';
import { handleCheckoutReturn, hasPlus } from './src/lib/payments';
import { moveInFor } from './src/lib/pool';
import { scheduleReminders } from './src/lib/reminders';
import { modeFor } from './src/lib/season';
import { StoreProvider, useStore } from './src/lib/store';
import Campus from './src/screens/Campus';
import ClassTab from './src/screens/Class';
import Matches from './src/screens/Matches';
import Me from './src/screens/Me';
import Onboarding from './src/screens/Onboarding';
import GenderPrompt from './src/screens/GenderPrompt';
import Paywall from './src/screens/Paywall';
import { InstallGate } from './src/screens/InstallPrompt';
import ParentView, { isParentPage } from './src/screens/ParentView';
import Checklist from './src/screens/Checklist';
import ShareCard from './src/screens/ShareCard';
import School from './src/screens/School';
import Swipe from './src/screens/Swipe';
import Verify from './src/screens/Verify';
import { C } from './src/ui';

type Tab = 'home' | 'matches' | 'class' | 'school' | 'me';

function Main() {
  const store = useStore();
  const [tab, setTab] = useState<Tab>('home');
  const [paywall, setPaywall] = useState(false);
  const [openChat, setOpenChat] = useState<string | null>(null);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [shareId, setShareId] = useState<string | null>(null);
  const [checklistId, setChecklistId] = useState<string | null>(null);

  // Keep deadline reminders in step with the profile (e.g. after switching to apartment hunting).
  const { me, remindersOn, loaded } = store;
  useEffect(() => {
    if (loaded && me && remindersOn) scheduleReminders(me);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, loaded]);

  // Payments (Stripe): when checkout sends the student back, confirm it and
  // turn on what they bought. Then ask Stripe whether Roomie+ is still active,
  // so a cancelled subscription turns off.
  const [paidNote, setPaidNote] = useState('');
  useEffect(() => {
    if (!loaded) return;
    (async () => {
      const r = await handleCheckoutReturn();
      if (r && 'item' in r && r.item !== 'parent') {
        if (r.item === 'plus') store.setPremium(true); else store.boost();
        setPaidNote(r.item === 'plus' ? 'Payment received. Roomie+ is on ⭐' : 'Payment received. Your boost is on 🚀');
        setTimeout(() => setPaidNote(''), 5000);
        if (r.item === 'plus') return;
      } else if (r && 'cancelled' in r) {
        setPaidNote('Checkout cancelled. You were not charged.');
        setTimeout(() => setPaidNote(''), 4000);
      }
      const has = await hasPlus();
      if (has !== null && has !== store.paidPremium) store.setPremium(has);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  if (!store.loaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator color={C.brand} />
      </View>
    );
  }
  if (!store.me) return <Onboarding />;
  if (!store.me.gender) return <GenderPrompt />;
  // Phone verification is required before using the app. The screen stays
  // open after the phone step so people can also verify their school email.
  const needsPhone = !store.verification.phone;
  if (needsPhone || verifyOpen) {
    return <Verify required={needsPhone} onPhoneConfirmed={() => setVerifyOpen(true)} onDone={() => setVerifyOpen(false)} />;
  }

  const mode = store.modeOverride ?? modeFor(moveInFor(store.me));
  const openPaywall = () => setPaywall(true);
  const tabs: { id: Tab; icon: string; label: string }[] = [
    mode === 'housing' ? { id: 'home', icon: '🔥', label: 'Find' } : { id: 'home', icon: '🎉', label: 'Hangouts' },
    { id: 'matches', icon: '💬', label: 'Matches' },
    { id: 'class', icon: '🎓', label: 'Class' },
    { id: 'school', icon: '🏫', label: 'Housing' },
    { id: 'me', icon: '👤', label: 'Me' },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? 32 : 0 }}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ fontSize: 24, fontWeight: '900', color: C.gold, letterSpacing: 3, flex: 1 }}>ROOMIE</Text>
        <Text style={{ fontSize: 12, color: C.sub }}>{mode === 'housing' ? '🏠 Housing mode' : '🎉 Campus mode'}</Text>
      </View>

      <View style={{ flex: 1 }}>
        {tab === 'home' &&
          (mode === 'housing' ? (
            <Swipe
              openPaywall={openPaywall}
              openShare={setShareId}
              openMatch={(id) => {
                setOpenChat(id);
                setTab('matches');
              }}
            />
          ) : (
            <Campus />
          ))}
        {tab === 'matches' && <Matches openId={openChat} setOpenId={setOpenChat} openPaywall={openPaywall} openShare={setShareId} openChecklist={setChecklistId} />}
        {tab === 'class' && <ClassTab goFind={() => setTab('home')} />}
        {tab === 'school' && <School />}
        {tab === 'me' && <Me openPaywall={openPaywall} openVerify={() => setVerifyOpen(true)} />}
      </View>

      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingBottom: Platform.OS === 'ios' ? 0 : 8 }}>
        {tabs.map((t) => (
          <Pressable key={t.id} onPress={() => setTab(t.id)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }} accessibilityRole="tab">
            <Text style={{ fontSize: 20 }}>{t.icon}</Text>
            <Text style={{ fontSize: 11, color: tab === t.id ? C.gold : C.sub, fontWeight: tab === t.id ? '700' : '400' }}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
      {paidNote ? (
        <View style={{ position: 'absolute', top: 54, left: 16, right: 16, backgroundColor: C.raised, borderColor: C.gold, borderWidth: 1, borderRadius: 14, padding: 12 }}>
          <Text style={{ color: C.text, fontWeight: '700', textAlign: 'center' }}>{paidNote}</Text>
        </View>
      ) : null}
      <Paywall visible={paywall} onClose={() => setPaywall(false)} />
      <ShareCard matchId={shareId} onClose={() => setShareId(null)} />
      <Checklist matchId={checklistId} onClose={() => setChecklistId(null)} />
      <StatusBar style="light" />
    </SafeAreaView>
  );
}

export default function App() {
  // Parents open their student's link at /parent: a separate page, no sign-up.
  if (isParentPage()) return <ParentView />;
  return (
    <StoreProvider>
      <Main />
      <InstallGate />
    </StoreProvider>
  );
}
