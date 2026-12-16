import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { getCollege } from '../data/schools';
import { Mode, modeFor, moveInDate, termLabel } from '../lib/season';
import { PRICE_SUB, useStore } from '../lib/store';
import { Avatar, Button, C, Card, Chip, T } from '../ui';

export default function Me({ openPaywall }: { openPaywall: () => void }) {
  const store = useStore();
  const me = store.me!;
  const c = getCollege(me.collegeId)!;
  const auto = modeFor(me.term);
  const switchDate = new Date(moveInDate(me.term).getTime() - 14 * 86_400_000).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const setMode = (m: Mode | null) => store.setModeOverride(m);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <Card style={{ alignItems: 'center' }}>
        <Avatar name={me.name} color={c.color} size={84} />
        <Text style={[T.h2, { marginTop: 10 }]}>
          {me.name}, {me.age}
        </Text>
        <Text style={T.sub}>
          {me.major} · {c.shortName} {termLabel(me.term)}
        </Text>
        <Text style={T.sub}>🏫 {me.highSchool}</Text>
        <Text style={[T.body, { marginTop: 10, textAlign: 'center' }]}>{me.bio}</Text>
        <Text style={[T.sub, { marginTop: 10 }]}>📱 {me.phone} (private) {me.instagram ? `· @${me.instagram}` : ''}</Text>
      </Card>

      <Card style={{ backgroundColor: store.premium ? '#E9F8EF' : '#FFF3D6' }}>
        <Text style={T.h3}>{store.premium ? 'Roomie+ is active ⭐' : `Roomie+ · ${PRICE_SUB}`}</Text>
        <Text style={[T.sub, { marginVertical: 6 }]}>See who liked you, unlimited swipes, dorm filters, and boosts.</Text>
        <Button title={store.premium ? 'Manage' : 'Upgrade'} kind="gold" onPress={openPaywall} />
      </Card>

      <Card>
        <Text style={T.h3}>App mode</Text>
        <Text style={[T.sub, { marginVertical: 6 }]}>
          The app switches to Campus mode (hangouts and events) automatically on {switchDate}, two weeks before move-in. Right now it's{' '}
          {auto === 'housing' ? 'Housing' : 'Campus'} mode. You can preview the other mode:
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Chip label="Automatic" on={store.modeOverride === null} onPress={() => setMode(null)} />
          <Chip label="🏠 Housing" on={store.modeOverride === 'housing'} onPress={() => setMode('housing')} />
          <Chip label="🎉 Campus" on={store.modeOverride === 'campus'} onPress={() => setMode('campus')} />
        </View>
      </Card>

      <Card>
        <Text style={T.h3}>Stay safe</Text>
        <Text style={[T.sub, { marginTop: 6 }]}>
          • Video chat before you commit to a roommate.{'\n'}• Never send money to someone you met online.{'\n'}• Only share your number with
          people you trust.{'\n'}• Report anyone who makes you uncomfortable.
        </Text>
      </Card>

      <Button title="Reset demo (start over)" kind="ghost" onPress={store.resetAll} />
      <Text style={[T.sub, { textAlign: 'center', marginTop: 12, color: C.sub }]}>Demo build · data saved on this device only</Text>
    </ScrollView>
  );
}
