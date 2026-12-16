import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Modal, ScrollView, Text, View } from 'react-native';
import { BuyResult, buyBoost, buyPlus, MANAGE_SUBSCRIPTION_URL, paymentsLive, restore, storePrices } from '../lib/payments';
import { FREE_SWIPES_PER_DAY, PRICE_BOOST, PRICE_SUB, useStore } from '../lib/store';
import { Button, C, Card, T } from '../ui';

// Real in-app purchases through RevenueCat when keys are set (see
// src/lib/payments.ts and docs/GETTING_PAID.md); demo mode otherwise.
export default function Paywall({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const store = useStore();
  const [busy, setBusy] = useState<'plus' | 'boost' | 'restore' | null>(null);
  const [msg, setMsg] = useState('');
  const [prices, setPrices] = useState<{ plus: string | null; boost: string | null }>({ plus: null, boost: null });
  useEffect(() => {
    if (visible) { setMsg(''); storePrices().then(setPrices); }
  }, [visible]);
  const subPrice = prices.plus ? `${prices.plus}/month` : PRICE_SUB;
  const boostPrice = prices.boost ?? PRICE_BOOST;

  const run = async (kind: 'plus' | 'boost', buy: () => Promise<BuyResult>, grant: () => void) => {
    setBusy(kind); setMsg('');
    const r = await buy();
    setBusy(null);
    if (r.ok) { grant(); onClose(); }
    else if (!r.cancelled) setMsg(r.message ?? 'Something went wrong. You were not charged.');
  };
  const onRestore = async () => {
    setBusy('restore');
    const has = await restore();
    setBusy(null);
    if (has) { store.setPremium(true); setMsg('Roomie+ restored ✓'); }
    else setMsg('No Roomie+ purchase found on this account.');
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
          <Text style={[T.h3, { color: C.good, textAlign: 'center', marginBottom: 14 }]}>You have Roomie+ ✓</Text>
        ) : (
          <Button title={busy === 'plus' ? 'Opening checkout…' : `Get Roomie+ · ${subPrice}`} kind="gold" onPress={() => !busy && run('plus', buyPlus, () => store.setPremium(true))} style={{ marginBottom: 10 }} />
        )}
        <Card>
          <Text style={T.h3}>🚀 Boost · {boostPrice}</Text>
          <Text style={[T.sub, { marginVertical: 6 }]}>Show your profile first to everyone at your school for 24 hours. Great right before a roommate deadline.</Text>
          {store.boostedUntil > Date.now() ? (
            <Text style={{ color: C.good, fontWeight: '700' }}>Boost active ✓</Text>
          ) : (
            <Button title={busy === 'boost' ? 'Opening checkout…' : `Boost me · ${boostPrice}`} kind="ghost" onPress={() => !busy && run('boost', buyBoost, store.boost)} />
          )}
        </Card>
        {busy ? <ActivityIndicator color={C.gold} style={{ marginBottom: 10 }} /> : null}
        {msg ? <Text style={[T.body, { textAlign: 'center', color: C.warn, marginBottom: 12 }]}>{msg}</Text> : null}
        {paymentsLive ? (
          <>
            <Text style={[T.sub, { textAlign: 'center', marginBottom: 10 }]}>
              Paid through your App Store or Google Play account. Roomie+ renews monthly until you cancel in your store settings.
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18, marginBottom: 14 }}>
              <Text style={{ color: C.sub, textDecorationLine: 'underline' }} onPress={() => !busy && onRestore()}>Restore purchases</Text>
              <Text style={{ color: C.sub, textDecorationLine: 'underline' }} onPress={() => Linking.openURL(MANAGE_SUBSCRIPTION_URL)}>Manage / cancel</Text>
            </View>
          </>
        ) : (
          <Text style={[T.sub, { textAlign: 'center', marginBottom: 14 }]}>Demo mode: purchases are simulated and free.</Text>
        )}
        <Button title="Not now" kind="ghost" onPress={onClose} />
      </ScrollView>
    </Modal>
  );
}
