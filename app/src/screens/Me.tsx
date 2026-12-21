import React, { useState } from 'react';
import { ScrollView, Share, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { buildSnapshot, parentLink } from '../lib/parentLink';
import { getCollege, schoolDisplayName } from '../data/schools';
import { colorsFor } from '../data/schoolColors';
import { monthLabel, moveInFor } from '../lib/pool';
import { Mode, modeFor, switchDate, termLabel } from '../lib/season';
import { inviteLink } from '../lib/invite';
import { PRICE_PARENT, PRICE_SUB, inviteCode, useStore } from '../lib/store';
import { Avatar, Button, C, Card, Chip, T } from '../ui';
import { BadgeRow } from './Swipe';
import ClassCard from './Growth';
import { canInstall, openInstallGuide } from './InstallPrompt';
import { cancelReminders, remindersFor, scheduleReminders } from '../lib/reminders';

export default function Me({ openPaywall, openVerify }: { openPaywall: () => void; openVerify: () => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const store = useStore();
  const me = store.me!;
  const color = (me.schoolId && (getCollege(me.schoolId)?.color ?? colorsFor(me.schoolId)?.primary)) || C.brandDark;
  const moveIn = moveInFor(me);
  const auto = modeFor(moveIn);
  const switchOn = moveIn
    ? switchDate(moveIn).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : null;

  const setMode = (m: Mode | null) => store.setModeOverride(m);
  const [reminderMsg, setReminderMsg] = useState('');
  const upcoming = remindersFor(me).slice(0, 3);

  const toggleReminders = async () => {
    if (store.remindersOn) {
      await cancelReminders();
      store.setRemindersOn(false);
      setReminderMsg('Reminders off.');
      return;
    }
    store.setRemindersOn(true);
    const res = await scheduleReminders(me);
    setReminderMsg(res.error ?? `${res.count} reminders set ✓`);
  };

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

      <ParentPassCard />

      {canInstall() && (
        <Card>
          <Text style={T.h3}>📲 Put ROOMIE on your Home Screen</Text>
          <Text style={[T.sub, { marginVertical: 6 }]}>Opens full screen like a normal app, one tap away.</Text>
          <Button title="Show me how" kind="ghost" onPress={openInstallGuide} />
        </Card>
      )}

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[T.h3, { flex: 1 }]}>⏰ Deadline reminders</Text>
          <Chip label={store.remindersOn ? 'On' : 'Off'} on={store.remindersOn} onPress={toggleReminders} />
        </View>
        <Text style={[T.sub, { marginBottom: 6 }]}>
          {me.housing === 'dorm'
            ? `We’ll notify you 7, 3 and 1 day before each ${schoolDisplayName(me)} housing deadline.`
            : 'We’ll remind you when to start looking, tour, and sign a lease.'}
        </Text>
        {upcoming.map((r) => (
          <Text key={r.at.toISOString() + r.title} style={T.sub}>
            • {r.at.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: {r.title}
          </Text>
        ))}
        {upcoming.length === 0 && <Text style={T.sub}>No upcoming deadlines on file for your school yet.</Text>}
        {!!reminderMsg && <Text style={[T.sub, { color: C.gold, marginTop: 6 }]}>{reminderMsg}</Text>}
      </Card>

      <ClassCard />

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

      {store.live ? (
        <>
          <Button
            title={confirmDelete ? 'Tap again to delete everything' : 'Delete my account'}
            kind="ghost"
            onPress={() => (confirmDelete ? store.resetAll() : setConfirmDelete(true))}
          />
          <Text style={[T.sub, { textAlign: 'center', marginTop: 12 }]}>
            {store.offline ? 'Can’t reach ROOMIE right now. Check your connection.' : 'Deletes your profile, matches and chats.'}
          </Text>
        </>
      ) : (
        <>
          <Button title="Reset demo (start over)" kind="ghost" onPress={store.resetAll} />
          <Text style={[T.sub, { textAlign: 'center', marginTop: 12 }]}>Demo build · data saved on this device only</Text>
        </>
      )}
    </ScrollView>
  );
}

// Parent Pass: send parents a page with deadlines, the roommate's verified
// badges and the shopping list. Parents can unlock the full page for $4.99.
function ParentPassCard() {
  const store = useStore();
  const [note, setNote] = useState('');
  const me = store.me!;
  const send = async () => {
    const matched = store.matches.map((id) => store.profiles.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
    const groupMembers = (store.group?.members ?? []).map((id) => store.profiles.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
    const link = parentLink(
      buildSnapshot(me, store.myBadges, matched, store.checklists, { agreements: store.agreements, group: store.group, groupMembers }),
    );
    const message = `Here's my ROOMIE page with my housing deadlines, my roommate's verified badges and what I need for my dorm: ${link}`;
    try {
      const r = await Share.share({ message });
      if (r.action === Share.sharedAction) setNote('Sent ✓');
    } catch {
      await Clipboard.setStringAsync(link);
      setNote('Link copied. Paste it in a text to your parents.');
    }
  };
  return (
    <Card>
      <Text style={T.h3}>👨‍👩‍👧 Send ROOMIE to your parents</Text>
      <Text style={[T.sub, { marginVertical: 6 }]}>
        They get a page with your deadlines, your roommate’s verified badges and your dorm shopping list, so they stop asking 😅
        Parents can unlock everything with a Parent Pass ({PRICE_PARENT} once).
      </Text>
      <Text style={[T.sub, { marginBottom: 8, fontSize: 12 }]}>Shares first names, schools, badges, your group, your roommate agreement and your list. Never phone numbers or chats.</Text>
      <Button title="📲 Send to my parents" kind="ghost" onPress={send} />
      {note ? <Text style={[T.sub, { marginTop: 6, color: C.good }]}>{note}</Text> : null}
    </Card>
  );
}
