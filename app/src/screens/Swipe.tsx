import React, { useEffect, useMemo, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { Badges, Profile } from '../data/demoProfiles';
import { QUIZ } from '../data/quiz';
import { getCollege, schoolDisplayName } from '../data/schools';
import { compatibility, sharedDorms } from '../lib/compat';
import { inPool, monthLabel } from '../lib/pool';
import { daysUntil, termLabel } from '../lib/season';
import { PRICE_BOOST } from '../lib/store';
import ClassCard from './Growth';
import { useStore } from '../lib/store';
import { Avatar, Button, C, Card, Chip, T } from '../ui';

export default function Swipe({
  openPaywall,
  openMatch,
  openShare,
}: {
  openPaywall: () => void;
  openMatch: (id: string) => void;
  openShare: (id: string) => void;
}) {
  const store = useStore();
  const me = store.me!;
  const isDorm = me.housing === 'dorm';
  const where = isDorm ? schoolDisplayName(me) : me.area;
  const [dormOnly, setDormOnly] = useState(false);
  const [justMatched, setJustMatched] = useState<Profile | null>(null);

  // Live mode: matches arrive from the server, also when someone likes you back later.
  useEffect(() => {
    if (!store.newMatch) return;
    const p = store.profiles.find((x) => x.id === store.newMatch);
    if (p) setJustMatched(p);
    store.clearNewMatch();
  }, [store.newMatch]);

  const deck = useMemo(
    () =>
      store.deckProfiles
        .filter((p) => inPool(me, p))
        .filter((p) => !store.swipes[p.id])
        .filter((p) => !dormOnly || sharedDorms(me.dorms, p.dorms).length > 0)
        .map((p) => ({ p, score: compatibility(me.answers, p.answers) }))
        // Verified profiles first, then best match.
        .sort((a, b) => Number(isVerified(b.p.badges)) - Number(isVerified(a.p.badges)) || b.score - a.score),
    [store.profiles, store.swipes, me, dormOnly],
  );

  const top = deck[0];

  // Boosts sell best in deadline weeks: show a nudge when a deadline is ≤ 7 days away.
  const college = isDorm && me.schoolId ? getCollege(me.schoolId) : undefined;
  const soon = college?.deadlines.map((d) => ({ ...d, days: daysUntil(d.date) })).find((d) => d.days >= 0 && d.days <= 7);
  const boosted = store.boostedUntil > Date.now();

  const act = (dir: 'like' | 'pass') => {
    if (!top) return;
    if (store.swipesLeft <= 0) return openPaywall();
    const matched = store.swipe(top.p.id, dir);
    if (matched) setJustMatched(top.p);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
        {isDorm && me.dorms.length > 0 && (
          <Chip
            label={`${store.premium ? '' : '🔒 '}Shares my dorm picks`}
            on={dormOnly}
            onPress={() => (store.premium ? setDormOnly(!dormOnly) : openPaywall())}
          />
        )}
        <Text style={T.sub}>{store.premium ? 'Unlimited swipes' : `${store.swipesLeft} swipes left today`}</Text>
      </View>

      {soon && college && (
        <Card style={{ borderColor: C.gold, backgroundColor: C.raised }}>
          <Text style={[T.h3, { color: C.gold }]}>
            ⏰ {college.shortName}: {soon.label.toLowerCase()} {soon.days === 0 ? 'today' : soon.days === 1 ? 'tomorrow' : `in ${soon.days} days`}
          </Text>
          {boosted ? (
            <Text style={[T.sub, { marginTop: 6, color: C.good }]}>🚀 Your boost is on: you’re shown first for 24 hours.</Text>
          ) : (
            <>
              <Text style={[T.sub, { marginVertical: 6 }]}>Everyone’s locking in roommates this week. Get shown first for 24 hours.</Text>
              <Button title={`🚀 Boost now · ${PRICE_BOOST}`} kind="gold" onPress={openPaywall} />
            </>
          )}
        </Card>
      )}

      {!top ? (
        <Card style={{ alignItems: 'center', paddingVertical: 40 }}>
          <Text style={{ fontSize: 40 }}>🎉</Text>
          <Text style={[T.h2, { marginTop: 8, textAlign: 'center' }]}>You’ve seen everyone for now</Text>
          <Text style={[T.sub, { textAlign: 'center', marginTop: 6 }]}>
            More people looking for {isDorm ? `${where} ${me.term ? termLabel(me.term) : ''} dorms` : `apartments in ${where}`} join every day.
            Invite friends from your school to grow the pool.
          </Text>
        </Card>
      ) : null}
      {!top ? (
        <ClassCard />
      ) : (
        <ProfileCard profile={top.p} score={top.score} />
      )}

      {top && (
        <View style={{ flexDirection: 'row', marginTop: 4 }}>
          <Button title="✕  Pass" kind="ghost" onPress={() => act('pass')} style={{ flex: 1, marginRight: 10 }} />
          <Button title="♥  Roommate?" onPress={() => act('like')} style={{ flex: 1 }} />
        </View>
      )}

      <Modal visible={!!justMatched} transparent animationType="fade" onRequestClose={() => setJustMatched(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 24 }}>
          <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
            <Text style={[T.h1, { color: C.gold }]}>It’s a match!</Text>
            <View style={{ flexDirection: 'row', marginVertical: 18 }}>
              <Avatar name={me.name} color={C.brandDark} />
              <View style={{ width: 12 }} />
              <Avatar name={justMatched?.name ?? '?'} color={C.brand} />
            </View>
            <Text style={[T.body, { textAlign: 'center', marginBottom: 18 }]}>
              You and {justMatched?.name} both want to room together{isDorm ? ` at ${where}` : ` in ${where}`}.
            </Text>
            <Button
              title="Send a message"
              onPress={() => {
                const id = justMatched!.id;
                setJustMatched(null);
                openMatch(id);
              }}
              style={{ alignSelf: 'stretch', marginBottom: 8 }}
            />
            <Button
              title="📸 Post our match"
              kind="gold"
              onPress={() => {
                const id = justMatched!.id;
                setJustMatched(null);
                openShare(id);
              }}
              style={{ alignSelf: 'stretch', marginBottom: 8 }}
            />
            <Button title="Keep swiping" kind="ghost" onPress={() => setJustMatched(null)} style={{ alignSelf: 'stretch' }} />
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
}

export const isVerified = (b: Badges) => b.phone && (b.school || b.id);

export function BadgeRow({ badges }: { badges: Badges }) {
  const items: [boolean, string][] = [
    [badges.phone, '📱 Phone'],
    [badges.school, '🏫 School email'],
    [badges.id, '🪪 ID checked'],
  ];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 }}>
      {items.map(([on, label]) => (
        <View
          key={label}
          style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginRight: 6, marginBottom: 6, backgroundColor: on ? 'rgba(61,214,140,0.15)' : C.raised }}
        >
          <Text style={{ fontSize: 12, color: on ? C.good : C.sub }}>
            {on ? '✓ ' : '✗ '}
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function ProfileCard({ profile: p, score }: { profile: Profile; score: number }) {
  const { me } = useStore();
  const college = p.schoolId ? getCollege(p.schoolId) : undefined;
  const shared = me ? sharedDorms(me.dorms, p.dorms) : [];
  const sameHs = me?.highSchool === p.highSchool;
  const verified = isVerified(p.badges);
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <View style={{ backgroundColor: college?.color ?? C.brandDark, height: 150, alignItems: 'center', justifyContent: 'center' }}>
        <Avatar name={p.name} color="rgba(255,255,255,0.2)" size={96} />
        <View style={{ position: 'absolute', top: 12, right: 12, backgroundColor: C.bg, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
          <Text style={{ fontWeight: '800', color: score >= 75 ? C.good : score >= 55 ? C.gold : C.bad }}>{score}% match</Text>
        </View>
        {verified && (
          <View style={{ position: 'absolute', top: 12, left: 12, backgroundColor: C.gold, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
            <Text style={{ fontWeight: '800', color: C.onGold, fontSize: 12 }}>✓ VERIFIED</Text>
          </View>
        )}
      </View>
      <View style={{ padding: 16 }}>
        <Text style={T.h1}>
          {p.name}, {p.age}
        </Text>
        <Text style={[T.sub, { marginBottom: 6 }]}>
          {p.focus} · {schoolDisplayName(p)}
          {p.housing === 'dorm' && p.term ? ` ${termLabel(p.term)}` : ''}
        </Text>
        <Text style={[T.sub, { marginBottom: 10 }]}>
          🏫 {p.highSchool} · Class of {p.classYear}
          {sameHs ? <Text style={{ color: C.gold }}>  ·  Same school as you!</Text> : null}
        </Text>
        <BadgeRow badges={p.badges} />
        <Text style={[T.body, { marginBottom: 12 }]}>{p.bio}</Text>
        {p.housing === 'dorm' ? (
          p.dorms.length > 0 && (
            <>
              <Text style={[T.h3, { marginBottom: 6 }]}>Dorm picks</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
                {p.dorms.map((d, i) => (
                  <Chip key={d} label={`${i + 1}. ${d}`} on={shared.includes(d)} />
                ))}
              </View>
              {shared.length > 0 && <Text style={[T.sub, { color: C.good, marginBottom: 10 }]}>You both picked {shared.join(', ')}</Text>}
            </>
          )
        ) : (
          <>
            <Text style={[T.h3, { marginBottom: 6 }]}>Apartment plans</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
              <Chip label={`📍 ${p.area}`} />
              {p.budget ? <Chip label={`💵 up to $${p.budget}/mo`} /> : null}
              {p.moveIn ? <Chip label={`📅 ${monthLabel(p.moveIn)}`} /> : null}
            </View>
          </>
        )}
        <Text style={[T.h3, { marginBottom: 6 }]}>Living style</Text>
        {QUIZ.slice(0, 5).map((q) => (
          <Text key={q.id} style={T.sub}>
            {q.prompt} <Text style={{ color: C.text, fontWeight: '600' }}>{q.options[p.answers[q.id]]}</Text>
          </Text>
        ))}
      </View>
    </Card>
  );
}
