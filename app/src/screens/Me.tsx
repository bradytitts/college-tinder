import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { getCollege, schoolDisplayName } from '../data/schools';
import { monthLabel, moveInFor } from '../lib/pool';
import { Mode, modeFor, switchDate, termLabel } from '../lib/season';
import { inviteLink } from '../lib/invite';
import { PRICE_SUB, inviteCode, useStore } from '../lib/store';
import { Avatar, Button, C, Card, Chip, T } from '../ui';
import { BadgeRow } from './Swipe';

export default function Me({ openPaywall, openVerify }: { openPaywall: () => void; openVerify: () => void }) {
  const store = useStore();
  const me = store.me!;
  const color = (me.schoolId && getCollege(me.schoolId)?.color) || C.brandDark;
  const moveIn = moveInFor(me);
  const auto = modeFor(moveIn);
  const switchOn = moveIn
    ? switchDate(moveIn).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : null;

  const setMode = (m: Mode | null) => store.setModeOverride(m);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <Card style={{ alignItems: 'center' }}>
        <Avatar name={me.name} color={color} size={84} />
        <Text style={[T.h2, { marginTop: 10 }]}>
          {me.name}, {me.age} {store.isVerified ? <Text style={{ color: C.gold }}>✓</Text> : null}
        </Text>
        <Text style={T.sub}>
          {me.focus} · {schoolDisplayName(me)}
          {me.housing === 'dorm' && me.term ? ` ${termLabel(me.term)}` : ''}
        </Text>
        <Text style={[T.sub, { marginBottom: 8 }]}>
          🏫 {me.highSchool} · Class of {me.classYear}
        </Text>
        {me.housing === 'apartment' && (
          <Text style={[T.sub, { marginBottom: 8 }]}>
            🏢 Apartment in {me.area} · up to ${me.budget}/mo · {me.moveIn ? monthLabel(me.moveIn) : ''}
          </Text>
        )}
        <BadgeRow badges={store.myBadges} />
        <Text style={[T.body, { textAlign: 'center' }]}>{me.bio}</Text>
        <Text style={[T.sub, { marginTop: 10 }]}>📱 {me.phone} (private) {me.instagram ? `· @${me.instagram}` : ''}</Text>
      </Card>

      {!store.isVerified && (
        <Card style={{ borderColor: C.gold }}>
          <Text style={[T.h3, { color: C.gold }]}>Get your ✓ Verified badge</Text>
          <Text style={[T.sub, { marginVertical: 6 }]}>Confirm your school email or do an ID check. Verified profiles are shown first.</Text>
          <Button title="Verify now" kind="gold" onPress={openVerify} />
        </Card>
      )}

      <Card style={{ borderColor: C.gold }}>
        <Text style={T.h3}>Invite friends 💌</Text>
        <Text style={[T.sub, { marginVertical: 6 }]}>
          Your code is on every match you post. The more people from your school join, the better your matches get.
        </Text>
        <Text style={{ color: C.gold, fontSize: 26, fontWeight: '900', letterSpacing: 2 }}>{inviteCode(me)}</Text>
        <Text style={[T.sub, { marginTop: 4 }]}>{inviteLink(inviteCode(me))}</Text>
        {me.referredBy && <Text style={[T.sub, { marginTop: 6 }]}>You joined with code {me.referredBy}</Text>}
      </Card>

      <Card style={{ borderColor: store.premium ? C.good : C.brand }}>
        <Text style={T.h3}>{store.premium ? 'Roomie+ is active ⭐' : `Roomie+ · ${PRICE_SUB}`}</Text>
        <Text style={[T.sub, { marginVertical: 6 }]}>See who liked you, unlimited swipes, dorm filters, and boosts.</Text>
        <Button title={store.premium ? 'Manage' : 'Upgrade'} onPress={openPaywall} />
      </Card>

      <Card>
        <Text style={T.h3}>App mode</Text>
        <Text style={[T.sub, { marginVertical: 6 }]}>
          {switchOn
            ? `The app switches to Campus mode (hangouts and events) automatically on ${switchOn}, two weeks before you move in. `
            : ''}
          Right now it's {auto === 'housing' ? 'Housing' : 'Campus'} mode. You can preview the other mode:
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
          • Video chat before you commit to a roommate.{'\n'}• Never send money, deposits or gift cards to someone you met online.{'\n'}• Only share
          your number with people you trust.{'\n'}• Tap ⋯ in any chat to report or block.
        </Text>
      </Card>

      <Button title="Reset demo (start over)" kind="ghost" onPress={store.resetAll} />
      <Text style={[T.sub, { textAlign: 'center', marginTop: 12 }]}>Demo build · data saved on this device only</Text>
    </ScrollView>
  );
}
