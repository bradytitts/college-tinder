import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, View } from 'react-native';
import { Item, manageSubscription, paymentsLive, startCheckout, stripeCustomer } from '../lib/payments';
import { FREE_SWIPES_PER_DAY, PRICE_BOOST, PRICE_SUB, useStore } from '../lib/store';
import { Button, C, Card, T } from '../ui';

// Real payments go through Stripe Checkout (Apple Pay, Google Pay, cards) once
// the Stripe keys are set on the server. Demo mode otherwise. See
// src/lib/payments.ts and docs/GETTING_PAID.md.
export default function Paywall({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const store = useStore();
  const [busy, setBusy] = useState<Item | 'manage' | null>(null);
  const [msg, setMsg] = useState('');
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (visible) { setMsg(''); setBusy(null); paymentsLive().then(setLive); }
  }, [visible]);

  const buy = async (item: Item) => {
    if (busy) return;
    setBusy(item); setMsg('');
    const r = await startCheckout(item);
    if ('demo' in r) {
      setBusy(null);
      if (item === 'plus') store.setPremium(true); else store.boost();
      onClose();
    } else if ('error' in r) {
      setBusy(null);
      setMsg(r.error);
    }
    // 'redirecting': the page is moving to Stripe; keep the spinner.
  };
  const manage = async () => {
    setBusy('manage');
    const err = await manageSubscription();
    if (err) { setBusy(null); setMsg(err); }
  };

  const perks = [
    ['👀', 'See who already liked you'],
    ['♾️', `Unlimited swipes (free: ${FREE_SWIPES_PER_DAY}/day)`],
    ['🏠', 'Filter by people who picked your dorms'],
    ['✓✓', 'Read receipts in chat'],
  ];
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingTop: 56 }}>
        <Text style={[T.h1, { marginBottom: 4, color: C.gold }]}>Roomie+ ⭐</Text>
        <Text style={[T.sub, { marginBottom: 18 }]}>Less than a soda a month. Cancel anytime.</Text>
        <Card>
          {perks.map(([icon, text]) => (
            <View key={text} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ width: 36, fontSize: 18 }}>{icon}</Text>
              <Text style={T.body}>{text}</Text>
            </View>
          ))}
        </Card>
        {store.premium ? (
          <>
            <Text style={[T.h3, { color: C.good, textAlign: 'center', marginBottom: 8 }]}>You have Roomie+ ✓</Text>
            {live && stripeCustomer() ? (
              <Text style={[T.sub, { textAlign: 'center', marginBottom: 14, textDecorationLine: 'underline' }]} onPress={manage}>
                Update card or cancel
              </Text>
            ) : null}
          </>
        ) : (
          <Button
            title={busy === 'plus' ? 'Opening secure checkout…' : `Get Roomie+ · ${PRICE_SUB}`}
            kind="gold"
            onPress={() => buy('plus')}
            style={{ marginBottom: 10 }}
          />
        )}
        <Card>
          <Text style={T.h3}>🚀 Boost · {PRICE_BOOST}</Text>
          <Text style={[T.sub, { marginVertical: 6 }]}>Show your profile first to everyone at your school for 24 hours. Great right before a roommate deadline.</Text>
          {store.boostedUntil > Date.now() ? (
            <Text style={{ color: C.good, fontWeight: '700' }}>Boost active ✓</Text>
          ) : (
            <Button title={busy === 'boost' ? 'Opening secure checkout…' : `Boost me · ${PRICE_BOOST}`} kind="ghost" onPress={() => buy('boost')} />
          )}
        </Card>
        {busy ? <ActivityIndicator color={C.gold} style={{ marginBottom: 10 }} /> : null}
        {msg ? <Text style={[T.body, { textAlign: 'center', color: C.bad, marginBottom: 12 }]}>{msg}</Text> : null}
        <View style={{ alignItems: 'center', marginBottom: 14 }}>
          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 6 }}>
            {['Apple Pay', 'Google Pay', 'Card'].map((m) => (
              <View key={m} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ color: C.text, fontSize: 12, fontWeight: '700' }}>{m}</Text>
              </View>
            ))}
          </View>
          <Text style={[T.sub, { textAlign: 'center' }]}>
            {live
              ? 'Secure checkout by Stripe. ROOMIE never sees your card number. Roomie+ renews monthly until you cancel.'
              : 'Demo mode: purchases are simulated and free.'}
          </Text>
        </View>
        <Button title="Not now" kind="ghost" onPress={onClose} />
      </ScrollView>
    </Modal>
  );
}
