import React from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { FREE_SWIPES_PER_DAY, PRICE_BOOST, PRICE_SUB, useStore } from '../lib/store';
import { Button, C, Card, T } from '../ui';

// Purchases are simulated for now. Wire these buttons to RevenueCat
// (App Store / Google Play in-app purchases) before launch.
export default function Paywall({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const store = useStore();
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
          <Button title={`Get Roomie+ · ${PRICE_SUB}`} kind="gold" onPress={() => { store.setPremium(true); onClose(); }} style={{ marginBottom: 10 }} />
        )}
        <Card>
          <Text style={T.h3}>🚀 Boost · {PRICE_BOOST}</Text>
          <Text style={[T.sub, { marginVertical: 6 }]}>Show your profile first to everyone at your school for 24 hours. Great right before a roommate deadline.</Text>
          {store.boostedUntil > Date.now() ? (
            <Text style={{ color: C.good, fontWeight: '700' }}>Boost active ✓</Text>
          ) : (
            <Button title={`Boost me · ${PRICE_BOOST}`} kind="ghost" onPress={() => { store.boost(); onClose(); }} />
          )}
        </Card>
        <Text style={[T.sub, { textAlign: 'center', marginBottom: 14 }]}>Demo mode: purchases are simulated and free.</Text>
        <Button title="Not now" kind="ghost" onPress={onClose} />
      </ScrollView>
    </Modal>
  );
}
