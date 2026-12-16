import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { Profile } from '../data/demoProfiles';
import { QUIZ } from '../data/quiz';
import { getCollege } from '../data/schools';
import { compatibility, sharedDorms } from '../lib/compat';
import { termLabel } from '../lib/season';
import { useStore } from '../lib/store';
import { Avatar, Button, C, Card, Chip, T } from '../ui';

export default function Swipe({ openPaywall, openMatch }: { openPaywall: () => void; openMatch: (id: string) => void }) {
  const store = useStore();
  const me = store.me!;
  const college = getCollege(me.collegeId)!;
  const [dormOnly, setDormOnly] = useState(false);
  const [justMatched, setJustMatched] = useState<Profile | null>(null);

  const deck = useMemo(
    () =>
      store.profiles
        .filter((p) => p.collegeId === me.collegeId && termLabel(p.term) === termLabel(me.term))
        .filter((p) => !store.swipes[p.id])
        .filter((p) => !dormOnly || sharedDorms(me.dorms, p.dorms).length > 0)
        .map((p) => ({ p, score: compatibility(me.answers, p.answers) }))
        .sort((a, b) => b.score - a.score),
    [store.profiles, store.swipes, me, dormOnly],
  );

  const top = deck[0];

  const act = (dir: 'like' | 'pass') => {
    if (!top) return;
    if (store.swipesLeft <= 0) return openPaywall();
    const matched = store.swipe(top.p.id, dir);
    if (matched) setJustMatched(top.p);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
        <Chip
          label={`${store.premium ? '' : '🔒 '}Shares my dorm picks`}
          on={dormOnly}
          onPress={() => (store.premium ? setDormOnly(!dormOnly) : openPaywall())}
        />
        <Text style={T.sub}>{store.premium ? 'Unlimited swipes' : `${store.swipesLeft} swipes left today`}</Text>
      </View>

      {!top ? (
        <Card style={{ alignItems: 'center', paddingVertical: 40 }}>
          <Text style={{ fontSize: 40 }}>🎉</Text>
          <Text style={[T.h2, { marginTop: 8, textAlign: 'center' }]}>You’ve seen everyone for now</Text>
          <Text style={[T.sub, { textAlign: 'center', marginTop: 6 }]}>
            More {college.shortName} {termLabel(me.term)} students join every day. Invite friends from your school to grow the pool.
          </Text>
        </Card>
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
            <Text style={[T.h1, { color: C.brand }]}>It’s a match!</Text>
            <View style={{ flexDirection: 'row', marginVertical: 18 }}>
              <Avatar name={me.name} color={C.text} />
              <View style={{ width: 12 }} />
              <Avatar name={justMatched?.name ?? '?'} color={college.color} />
            </View>
            <Text style={[T.body, { textAlign: 'center', marginBottom: 18 }]}>
              You and {justMatched?.name} both want to room together at {college.shortName}.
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
            <Button title="Keep swiping" kind="ghost" onPress={() => setJustMatched(null)} style={{ alignSelf: 'stretch' }} />
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
}

export function ProfileCard({ profile: p, score }: { profile: Profile; score: number }) {
  const { me } = useStore();
  const college = getCollege(p.collegeId)!;
  const shared = me ? sharedDorms(me.dorms, p.dorms) : [];
  const sameHs = me?.highSchool === p.highSchool;
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <View style={{ backgroundColor: college.color, height: 150, alignItems: 'center', justifyContent: 'center' }}>
        <Avatar name={p.name} color="rgba(255,255,255,0.25)" size={96} />
        <View style={{ position: 'absolute', top: 12, right: 12, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
          <Text style={{ fontWeight: '800', color: score >= 75 ? C.good : score >= 55 ? C.warn : C.brandDark }}>{score}% match</Text>
        </View>
      </View>
      <View style={{ padding: 16 }}>
        <Text style={T.h1}>
          {p.name}, {p.age} {p.verified ? <Text style={{ fontSize: 18, color: '#1D9BF0' }}>✓</Text> : null}
        </Text>
        <Text style={[T.sub, { marginBottom: 10 }]}>
          {p.major} · {college.shortName} {termLabel(p.term)}
        </Text>
        <Text style={[T.sub, { marginBottom: 10 }]}>
          🏫 {p.highSchool}
          {sameHs ? '  ·  Same school as you!' : ''}
        </Text>
        <Text style={[T.body, { marginBottom: 12 }]}>{p.bio}</Text>
        <Text style={[T.h3, { marginBottom: 6 }]}>Dorm picks</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
          {p.dorms.map((d, i) => (
            <Chip key={d} label={`${i + 1}. ${d}`} on={shared.includes(d)} />
          ))}
        </View>
        {shared.length > 0 && <Text style={[T.sub, { color: C.good, marginBottom: 10 }]}>You both picked {shared.join(', ')}</Text>}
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
