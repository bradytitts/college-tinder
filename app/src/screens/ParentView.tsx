import React, { useEffect, useState } from 'react';
import { Linking, Platform, SafeAreaView, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { CHECKLIST } from '../data/checklist';
import { Badges } from '../data/demoProfiles';
import { getCollege, schoolDisplayName } from '../data/schools';
import { amazonLink, DISCLOSURE, targetLink } from '../lib/affiliate';
import { ParentSnapshot, readSnapshot } from '../lib/parentLink';
import { handleCheckoutReturn, parentPassLive, startCheckout } from '../lib/payments';
import { monthLabel } from '../lib/pool';
import { daysUntil, termLabel } from '../lib/season';
import { PRICE_PARENT } from '../lib/store';
import { Button, C, Card, T } from '../ui';

// The page parents open from their student's link (/parent#d=...).
// Free: where their student is headed, the next deadline, how ROOMIE keeps
// students safe. Parent Pass ($4.99 once): roommate check, every deadline,
// and the shopping list with buy links.

const SNAP_KEY = 'roomie-parent-snapshot';
const PASS_KEY = 'roomie-parent-pass';

const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} },
};

export function isParentPage(): boolean {
  return Platform.OS === 'web' && typeof window !== 'undefined' && window.location.pathname.startsWith('/parent');
}

const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

export default function ParentView() {
  const [snap, setSnap] = useState<ParentSnapshot | null>(null);
  const [ready, setReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [live, setLive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    // Keep the student's info on this device, so it's still here after the
    // trip to Stripe's checkout page.
    let s = readSnapshot(window.location.hash);
    if (s) store.set(SNAP_KEY, JSON.stringify(s));
    else { try { s = JSON.parse(store.get(SNAP_KEY) ?? 'null'); } catch { s = null; } }
    setSnap(s);
    setUnlocked(store.get(PASS_KEY) === '1');
    parentPassLive().then(setLive);
    handleCheckoutReturn().then((r) => {
      if (r && 'item' in r && r.item === 'parent') {
        store.set(PASS_KEY, '1'); setUnlocked(true); setNote('Payment received. Parent Pass unlocked ✓');
      } else if (r && 'cancelled' in r) setNote('Checkout cancelled. You were not charged.');
    });
    setReady(true);
  }, []);

  const unlock = async () => {
    if (busy) return;
    setBusy(true); setNote('');
    const r = await startCheckout('parent');
    if ('demo' in r) { store.set(PASS_KEY, '1'); setUnlocked(true); setBusy(false); }
    else if ('error' in r) { setNote(r.error); setBusy(false); }
  };

  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <Text style={{ color: C.gold, fontWeight: '900', letterSpacing: 5, fontSize: 22, textAlign: 'center', marginTop: 8 }}>ROOMIE</Text>
        <Text style={[T.sub, { textAlign: 'center', marginBottom: 16 }]}>for parents</Text>
        {note ? (
          <Card style={{ borderColor: C.gold }}><Text style={[T.body, { textAlign: 'center', fontWeight: '700' }]}>{note}</Text></Card>
        ) : null}
        {!snap ? <NoSnapshot /> : (
          <>
            <Student s={snap} />
            <NextDate s={snap} />
            {unlocked ? (
              <>
                {snap.group && <GroupCard s={snap} />}
                <RoommateCheck s={snap} />
                <AgreementCard s={snap} />
                {snap.housing === 'dorm' && <AllDeadlines s={snap} />}
                <ShoppingList s={snap} />
              </>
            ) : (
              <Locked onUnlock={unlock} busy={busy} live={live} name={snap.name} />
            )}
            <Safety />
            <Text style={[T.sub, { textAlign: 'center', marginTop: 6 }]}>
              Shared by {snap.name} on {new Date(snap.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}. Ask them to send the link again for the latest.
            </Text>
          </>
        )}
      </ScrollView>
      <StatusBar style="light" />
    </SafeAreaView>
  );
}

function NoSnapshot() {
  return (
    <Card>
      <Text style={T.h2}>Open the link your student sent</Text>
      <Text style={[T.sub, { marginTop: 6 }]}>
        This page shows your student’s housing deadlines, their roommate’s verified badges and the dorm shopping list. Ask them to tap
        “Send to my parents” on the Me tab in ROOMIE and text you the link.
      </Text>
    </Card>
  );
}

function BadgeList({ b }: { b: Badges }) {
  const rows: [boolean, string][] = [[b.phone, 'Phone number confirmed'], [b.school, 'High school email confirmed'], [b.id, 'Student ID checked by a person']];
  return (
    <View style={{ marginTop: 6 }}>
      {rows.map(([ok, label]) => (
        <Text key={label} style={[T.body, { color: ok ? C.good : C.sub, marginBottom: 2 }]}>{ok ? '✓' : '–'} {label}</Text>
      ))}
    </View>
  );
}

function Student({ s }: { s: ParentSnapshot }) {
  const where = schoolDisplayName(s);
  const plan =
    s.housing === 'dorm'
      ? `Dorm${s.term ? ` · ${termLabel(s.term)}` : ''}${s.dorms.length ? ` · top pick: ${s.dorms[0]}` : ''}`
      : `Shared apartment in ${s.area ?? 'town'}${s.budget ? ` · up to $${s.budget}/mo` : ''}${s.moveIn ? ` · moving in ${monthLabel(s.moveIn)}` : ''}`;
  return (
    <Card>
      <Text style={T.h2}>{s.name}’s roommate search</Text>
      <Text style={[T.sub, { marginTop: 2 }]}>{s.highSchool} · Class of {s.classYear}</Text>
      <Text style={[T.body, { marginTop: 10, fontWeight: '700' }]}>Headed to {where}</Text>
      <Text style={T.sub}>{plan}</Text>
      <BadgeList b={s.badges} />
    </Card>
  );
}

function NextDate({ s }: { s: ParentSnapshot }) {
  const c = s.schoolId ? getCollege(s.schoolId) : undefined;
  if (s.housing === 'apartment' && s.moveIn) {
    const days = daysUntil(`${s.moveIn}-01`);
    return (
      <Card style={{ borderColor: C.gold }}>
        <Text style={[T.h3, { color: C.gold }]}>🏠 Move-in: {monthLabel(s.moveIn)}</Text>
        <Text style={T.sub}>{days > 0 ? `About ${days} days away. Most leases are signed 60–90 days before move-in.` : 'Move-in month is here.'}</Text>
      </Card>
    );
  }
  if (!c) return null;
  const next = c.deadlines.find((d) => daysUntil(d.date) >= 0);
  if (!next) return null;
  const days = daysUntil(next.date);
  return (
    <Card style={{ borderColor: C.gold }}>
      <Text style={[T.h3, { color: C.gold }]}>⏰ Next {c.shortName} housing date</Text>
      <Text style={[T.body, { marginTop: 4, fontWeight: '700' }]}>{next.label}</Text>
      <Text style={T.sub}>{fmt(next.date)} · {days === 0 ? 'today' : `${days} days`}{next.verified ? '' : ' (estimated, check the school site)'}</Text>
    </Card>
  );
}

function Locked({ onUnlock, busy, live, name }: { onUnlock: () => void; busy: boolean; live: boolean; name: string }) {
  const items = [
    ['🛡️', 'Roommate check', `Who ${name} matched with, their verified badges, and how well their habits line up.`],
    ['📝', 'Roommate agreement', 'What they agreed on: quiet hours, guests, cleaning, sharing, and who signed.'],
    ['📅', 'Every housing deadline', 'All the key dates and the housing portal link, in one place.'],
    ['🛒', 'Who’s bringing what', 'The dorm shopping list the roommates split, with buy links.'],
  ];
  return (
    <Card style={{ borderColor: C.brand }}>
      <Text style={[T.h2, { color: C.gold }]}>Parent Pass · {PRICE_PARENT}</Text>
      <Text style={[T.sub, { marginTop: 4, marginBottom: 12 }]}>One time, not a subscription.</Text>
      {items.map(([icon, title, body]) => (
        <View key={title} style={{ flexDirection: 'row', marginBottom: 12 }}>
          <Text style={{ fontSize: 20, width: 34 }}>{icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[T.body, { fontWeight: '700' }]}>🔒 {title}</Text>
            <Text style={T.sub}>{body}</Text>
          </View>
        </View>
      ))}
      <Button title={busy ? 'Opening secure checkout…' : `Unlock for ${PRICE_PARENT}`} kind="gold" onPress={onUnlock} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 }}>
        {['Apple Pay', 'Google Pay', 'Card'].map((m) => (
          <View key={m} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
            <Text style={{ color: C.text, fontSize: 12, fontWeight: '700' }}>{m}</Text>
          </View>
        ))}
      </View>
      <Text style={[T.sub, { textAlign: 'center', marginTop: 6 }]}>
        {live ? 'Secure checkout by Stripe.' : 'Demo mode: unlocking is free.'}
      </Text>
    </Card>
  );
}

function RoommateCheck({ s }: { s: ParentSnapshot }) {
  return (
    <Card>
      <Text style={T.h2}>🛡️ Roommate check</Text>
      {s.roommates.length === 0 ? (
        <Text style={[T.sub, { marginTop: 6 }]}>{s.name} hasn’t matched with a roommate yet. Ask them to send the link again after they match.</Text>
      ) : (
        s.roommates.map((r) => (
          <View key={r.name} style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[T.h3]}>{r.name}{r.schoolId ? ` · ${schoolDisplayName({ path: 'college', schoolId: r.schoolId })}` : ''}</Text>
              <Text style={{ color: C.gold, fontWeight: '900', fontSize: 18 }}>{r.score}% match</Text>
            </View>
            <BadgeList b={r.badges} />
            {r.same.length > 0 && <Text style={[T.body, { marginTop: 6 }]}>👍 Same answers on: {r.same.join(', ')}</Text>}
            {r.differ.length > 0 && <Text style={[T.body, { marginTop: 4 }]}>💬 Worth talking about: {r.differ.join(', ')}</Text>}
          </View>
        ))
      )}
    </Card>
  );
}

function AllDeadlines({ s }: { s: ParentSnapshot }) {
  const c = s.schoolId ? getCollege(s.schoolId) : undefined;
  if (!c) return null;
  return (
    <Card>
      <Text style={T.h2}>📅 {c.shortName} housing dates</Text>
      {c.deadlines.map((d) => {
        const past = daysUntil(d.date) < 0;
        return (
          <View key={d.label + d.date} style={{ flexDirection: 'row', marginTop: 8, opacity: past ? 0.5 : 1 }}>
            <Text style={[T.body, { width: 110, fontWeight: '700' }]}>{fmt(d.date)}</Text>
            <Text style={[T.body, { flex: 1 }]}>{d.label}{d.verified ? '' : ' (est.)'}</Text>
          </View>
        );
      })}
      <Button title="Open the housing portal ↗" kind="ghost" onPress={() => Linking.openURL(c.portalUrl)} style={{ marginTop: 12 }} />
      <Text style={[T.sub, { marginTop: 6 }]}>Questions: {c.contact}</Text>
    </Card>
  );
}

function ShoppingList({ s }: { s: ParentSnapshot }) {
  const claims = s.list?.claims ?? {};
  const mine = CHECKLIST.filter((i) => (i.shared ? claims[i.id] === 'me' || claims[i.id] === 'both' : claims[i.id] !== 'skip'));
  const theirs = CHECKLIST.filter((i) => i.shared && (claims[i.id] === 'them'));
  return (
    <Card>
      <Text style={T.h2}>🛒 Who’s bringing what</Text>
      {!s.list && <Text style={[T.sub, { marginTop: 4 }]}>{s.name} and their roommate haven’t split the shared items yet. Here’s what each student usually needs.</Text>}
      <Text style={[T.h3, { marginTop: 10 }]}>{s.name} brings</Text>
      {mine.map((i) => (
        <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
          <Text style={[T.body, { flex: 1 }]}>{i.name}</Text>
          <Text style={{ color: C.gold, fontWeight: '700', marginRight: 12 }} onPress={() => Linking.openURL(amazonLink(i.search))}>Amazon ↗</Text>
          <Text style={{ color: C.gold, fontWeight: '700' }} onPress={() => Linking.openURL(targetLink(i.search))}>Target ↗</Text>
        </View>
      ))}
      {s.list && theirs.length > 0 && (
        <>
          <Text style={[T.h3, { marginTop: 12 }]}>{s.list.roommate} brings</Text>
          <Text style={T.sub}>{theirs.map((i) => i.name).join(', ')}</Text>
        </>
      )}
      <Text style={[T.sub, { marginTop: 10, fontSize: 12 }]}>{DISCLOSURE}</Text>
    </Card>
  );
}

function Safety() {
  return (
    <Card>
      <Text style={T.h3}>How ROOMIE keeps students safe</Text>
      {[
        'Every account confirms a phone number. Verified badges mean a school email or a student ID was checked.',
        'Phone numbers are never shown. Students share theirs only inside a match, and only if they choose to.',
        'Anyone can be reported or blocked in one tap.',
        'Apartment seekers see rental scam warnings: never pay a deposit before touring or signing a lease.',
      ].map((t) => (
        <Text key={t} style={[T.sub, { marginTop: 6 }]}>• {t}</Text>
      ))}
    </Card>
  );
}

function GroupCard({ s }: { s: ParentSnapshot }) {
  const g = s.group!;
  return (
    <Card>
      <Text style={T.h2}>👥 {g.name}</Text>
      <Text style={[T.sub, { marginTop: 2 }]}>{g.members.length + 1} of {g.size} people</Text>
      {g.members.map((m) => (
        <View key={m.name} style={{ marginTop: 10 }}>
          <Text style={[T.body, { fontWeight: '700' }]}>{m.name}</Text>
          <BadgeList b={m.badges} />
        </View>
      ))}
    </Card>
  );
}

function AgreementCard({ s }: { s: ParentSnapshot }) {
  const a = s.agreement;
  if (!a) {
    return (
      <Card>
        <Text style={T.h2}>📝 Roommate agreement</Text>
        <Text style={[T.sub, { marginTop: 4 }]}>Not made yet. It’s in every ROOMIE chat: quiet hours, guests, cleaning and sharing, signed by everyone.</Text>
      </Card>
    );
  }
  const sections = [...new Set(a.items.map((i) => i.section))];
  const allSigned = a.signed.length === a.everyone.length;
  return (
    <Card>
      <Text style={T.h2}>📝 Roommate agreement</Text>
      <Text style={[T.sub, { marginTop: 2 }]}>
        With {a.with} · {allSigned ? 'signed by everyone ✓' : `signed by ${a.signed.length} of ${a.everyone.length}`}
      </Text>
      {sections.map((sec) => (
        <View key={sec} style={{ marginTop: 10 }}>
          <Text style={[T.h3, { color: C.gold }]}>{sec}</Text>
          {a.items.filter((i) => i.section === sec).map((i) => (
            <Text key={i.prompt} style={[T.body, { marginTop: 3 }]}>
              <Text style={{ color: C.sub }}>{i.prompt}: </Text>{i.answer}
            </Text>
          ))}
        </View>
      ))}
      {a.notes ? <Text style={[T.body, { marginTop: 10 }]}><Text style={{ color: C.sub }}>Notes: </Text>{a.notes}</Text> : null}
    </Card>
  );
}
