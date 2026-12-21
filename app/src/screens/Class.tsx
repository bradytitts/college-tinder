import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { CLASSMATES, Classmate, INVITE_PRIZE } from '../data/classmates';
import { colorsFor, ROOMIE_COLORS } from '../data/schoolColors';
import { getCollege, OTHER_SCHOOLS, OUT_OF_STATE, schoolDisplayName } from '../data/schools';
import { inviteLink } from '../lib/invite';
import { INVITES_PER_REWARD, MAX_FREE_MONTHS, inviteCode, useStore } from '../lib/store';
import { Button, C, Card, Chip, T } from '../ui';

// 🎓 Class tab: the two screens that pull a whole senior class in.
//  1. Invite rewards: every 3 friends who join with your code = a free month
//     of Roomie+, plus a monthly prize for the top inviter at each school.
//  2. "Where's everyone going?": which colleges your classmates picked.
// Real numbers in live mode; sample data in the demo.

const DEMO_FRIENDS = ['Ava M.', 'Cole R.', 'Lily T.', 'Jude P.', 'Nora K.', 'Beau S.', 'Ruby D.'];

type Mate = Omit<Classmate, 'sample'> & { schoolName?: string | null };

/** My classmates (not me): real ones from the server when live, sample ones in the demo. */
function useClassmates(): Mate[] {
  const store = useStore();
  const me = store.me!;
  return useMemo(() => {
    if (!store.live) return CLASSMATES;
    return (store.classBoard ?? [])
      .filter((r) => !r.isMe)
      .map((r, i) => ({
        id: `b${i}`,
        name: r.name,
        highSchool: r.highSchool as Classmate['highSchool'],
        classYear: me.classYear,
        schoolId: r.headedTo === 'deciding' || r.headedTo === 'working' ? null : r.headedTo,
        working: r.headedTo === 'working' || undefined,
        invites: r.invites,
        schoolName: r.schoolName,
      }));
  }, [store.live, store.classBoard, me.classYear]);
}

export default function ClassTab({ goFind }: { goFind: () => void }) {
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={[T.h1, { marginBottom: 12 }]}>Your class</Text>
      <InviteRewards />
      <WhereEveryonesGoing goFind={goFind} />
    </ScrollView>
  );
}

// ---------- 1. Invite rewards ----------

function InviteRewards() {
  const store = useStore();
  const me = store.me!;
  const code = inviteCode(me);
  const link = inviteLink(code);
  const hsShort = me.highSchool.replace(' High School', '');
  const n = store.referrals.length;
  const maxed = store.freeMonthsEarned >= MAX_FREE_MONTHS;
  const inCycle = maxed ? INVITES_PER_REWARD : n % INVITES_PER_REWARD;
  const freeUntil = store.freePlusUntil > Date.now() ? new Date(store.freePlusUntil) : null;

  const share = async () => {
    try {
      await Share.share({ message: `Join me on ROOMIE to find your college roommate 🏠 Use my code ${code}: ${link}` });
    } catch {}
  };

  const mates = useClassmates();
  const board = useMemo(() => {
    const rows = mates.filter((c) => c.highSchool === me.highSchool && c.classYear === me.classYear && c.invites > 0)
      .map((c) => ({ id: c.id, name: c.name, invites: c.invites, me: false }));
    rows.push({ id: 'me', name: 'You', invites: n, me: true });
    return rows.sort((a, b) => b.invites - a.invites || (a.me ? -1 : 1));
  }, [mates, me.highSchool, me.classYear, n]);
  const myRank = board.findIndex((r) => r.me) + 1;

  return (
    <Card style={{ borderColor: C.gold }}>
      <Text style={[T.h2, { color: C.gold }]}>🎁 Invite {INVITES_PER_REWARD} friends, get a month free</Text>
      <Text style={[T.sub, { marginTop: 4, marginBottom: 12 }]}>
        Every {INVITES_PER_REWARD} friends who sign up with your code = 1 month of Roomie+ free (up to {MAX_FREE_MONTHS}).
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        {Array.from({ length: INVITES_PER_REWARD }).map((_, i) => (
          <View
            key={i}
            style={{
              width: 44, height: 44, borderRadius: 22, marginRight: 8, alignItems: 'center', justifyContent: 'center',
              backgroundColor: i < inCycle ? C.gold : C.raised, borderWidth: 1, borderColor: i < inCycle ? C.gold : C.line,
            }}
          >
            <Text style={{ fontSize: 18, color: i < inCycle ? C.onGold : C.sub, fontWeight: '800' }}>{i < inCycle ? '✓' : i + 1}</Text>
          </View>
        ))}
        <View style={{ flex: 1 }}>
          <Text style={[T.body, { fontWeight: '700' }]}>
            {maxed ? 'Max reward reached 🎉' : `${INVITES_PER_REWARD - inCycle} more for your next free month`}
          </Text>
          <Text style={T.sub}>{n} {n === 1 ? 'friend has' : 'friends have'} joined with {code}</Text>
        </View>
      </View>

      {freeUntil ? (
        <Text style={[T.body, { color: C.good, fontWeight: '700', marginBottom: 8 }]}>
          ⭐ Roomie+ free until {freeUntil.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} ({store.freeMonthsEarned} {store.freeMonthsEarned === 1 ? 'month' : 'months'} earned)
        </Text>
      ) : null}

      <Button title="💬 Send my invite link" kind="gold" onPress={share} style={{ marginBottom: 8 }} />
      {!store.live && (
        <Text style={[T.sub, { textAlign: 'center', marginBottom: 12, textDecorationLine: 'underline' }]} onPress={() => store.addReferral(DEMO_FRIENDS[n % DEMO_FRIENDS.length])}>
          (Demo) A friend joins with my code
        </Text>
      )}
      {n > 0 && (
        <Text style={[T.sub, { marginBottom: 12 }]}>Joined with your code: {store.referrals.map((r) => r.name).join(', ')}</Text>
      )}

      <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 }}>
        <Text style={T.h3}>🏆 Top inviters · {hsShort} ’{String(me.classYear).slice(-2)}</Text>
        {!store.live && <Text style={[T.sub, { marginBottom: 8 }]}>#1 this month wins a {INVITE_PRIZE}</Text>}
        {board.slice(0, 5).map((r, i) => (
          <LeaderRow key={r.id} rank={i + 1} name={r.name} invites={r.invites} me={r.me} />
        ))}
        {myRank > 5 && (
          <>
            <Text style={[T.sub, { textAlign: 'center' }]}>⋯</Text>
            <LeaderRow rank={myRank} name="You" invites={n} me />
          </>
        )}
      </View>
    </Card>
  );
}

function LeaderRow({ rank, name, invites, me }: { rank: number; name: string; invites: number; me: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 8, borderRadius: 10, backgroundColor: me ? C.raised : 'transparent' }}>
      <Text style={{ width: 30, color: rank === 1 ? C.gold : C.sub, fontWeight: '800' }}>{rank === 1 ? '👑' : `#${rank}`}</Text>
      <Text style={[T.body, { flex: 1, fontWeight: me ? '800' : '400', color: me ? C.gold : C.text }]}>{name}</Text>
      <Text style={[T.body, { fontWeight: '700' }]}>{invites}</Text>
    </View>
  );
}

// ---------- 2. Where's everyone going? ----------

type Dest = { key: string; label: string; colors: [string, string]; people: string[]; hasMe: boolean; schoolId?: string };

function destLabel(schoolId: string | null, working?: boolean, typedName?: string | null): string {
  if (working) return 'Working / gap year';
  if (!schoolId) return 'Still deciding';
  return getCollege(schoolId)?.shortName ?? OTHER_SCHOOLS.find((o) => o.id === schoolId)?.name ?? OUT_OF_STATE[schoolId]?.short ?? typedName ?? schoolId;
}

function WhereEveryonesGoing({ goFind }: { goFind: () => void }) {
  const store = useStore();
  const me = store.me!;
  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  const [open, setOpen] = useState<string | null>(null);
  const hsShort = me.highSchool.replace(' High School', '');
  const decided = me.decided !== false;
  const myKey = me.path === 'working' ? 'working' : decided ? me.schoolId ?? me.schoolName ?? 'deciding' : 'deciding';

  const mates = useClassmates();
  const dests = useMemo(() => {
    const pool = mates.filter((c) => c.classYear === me.classYear && (scope === 'all' || c.highSchool === me.highSchool));
    const map = new Map<string, Dest>();
    const add = (key: string, label: string, person: string, schoolId: string | undefined, isMe: boolean) => {
      if (!map.has(key)) {
        const col = schoolId ? colorsFor(schoolId) : undefined;
        const colors: [string, string] =
          key === 'deciding' ? ['#3A3546', '#A39DAF'] : key === 'working' ? ['#1F4E5F', '#9ED8E5'] : [col?.primary ?? ROOMIE_COLORS.primary, col?.secondary ?? ROOMIE_COLORS.secondary];
        map.set(key, { key, label, colors, people: [], hasMe: false, schoolId });
      }
      const d = map.get(key)!;
      d.people.push(person);
      if (isMe) d.hasMe = true;
    };
    for (const c of pool) {
      const key = c.working ? 'working' : c.schoolId ?? 'deciding';
      add(key, destLabel(c.schoolId, c.working, c.schoolName), scope === 'all' ? `${c.name} · ${c.highSchool.replace(' High School', '')}` : c.name, c.schoolId ?? undefined, false);
    }
    if (!me.hideFromBoard) {
      const label =
        myKey === 'deciding' ? 'Still deciding'
        : myKey === 'working' ? 'Working / gap year'
        : schoolDisplayName(me);
      add(myKey, label, 'You', me.schoolId, true);
    }
    return [...map.values()].sort((a, b) => (a.key === 'deciding' ? 1 : b.key === 'deciding' ? -1 : b.people.length - a.people.length));
  }, [mates, scope, me, myKey]);

  const total = dests.reduce((a, d) => a + d.people.length, 0);
  const deciding = dests.find((d) => d.key === 'deciding')?.people.length ?? 0;
  const max = Math.max(...dests.map((d) => d.people.length), 1);

  return (
    <Card>
      <Text style={T.h2}>🗺️ Where’s everyone going?</Text>
      <Text style={[T.sub, { marginTop: 4, marginBottom: 10 }]}>
        Class of {me.classYear} · {total} seniors shared their plans · {deciding} still deciding
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
        <Chip label={`${hsShort} only`} on={scope === 'mine'} onPress={() => setScope('mine')} />
        <Chip label={store.live ? 'Every high school' : 'All 3 high schools'} on={scope === 'all'} onPress={() => setScope('all')} />
      </View>

      {dests.map((d) => {
        const isOpen = open === d.key;
        return (
          <Pressable key={d.key} onPress={() => setOpen(isOpen ? null : d.key)} style={{ marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: d.colors[0], borderWidth: 3, borderColor: d.colors[1], marginRight: 10 }} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={[T.body, { fontWeight: '700' }]}>
                    {d.label}
                    {d.hasMe ? <Text style={{ color: C.gold }}>  · you</Text> : null}
                  </Text>
                  <Text style={[T.body, { fontWeight: '800' }]}>{d.people.length}</Text>
                </View>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: C.raised, marginTop: 4 }}>
                  <View style={{ height: 6, borderRadius: 3, width: `${(d.people.length / max) * 100}%`, backgroundColor: d.key === 'deciding' ? C.sub : d.colors[1] }} />
                </View>
              </View>
            </View>
            {isOpen && (
              <View style={{ marginLeft: 44, marginTop: 6 }}>
                <Text style={T.sub}>{d.people.join(' · ')}</Text>
                {d.hasMe && d.key !== 'deciding' && d.key !== 'working' && (
                  <Button title={`🔥 Find a roommate going to ${d.label}`} kind="ghost" onPress={goFind} style={{ marginTop: 8 }} />
                )}
              </View>
            )}
          </Pressable>
        );
      })}
      <Text style={[T.sub, { marginBottom: 10 }]}>Tap a school to see who’s going.</Text>

      <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10 }}>
        <Text style={[T.h3, { marginBottom: 6 }]}>Your spot on the board</Text>
        {me.path !== 'working' && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            <Chip label="✅ I’ve committed" on={decided} onPress={() => store.setBoardPrefs({ decided: true })} />
            <Chip label="🤔 Still deciding" on={!decided} onPress={() => store.setBoardPrefs({ decided: false })} />
          </View>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Chip
            label={me.hideFromBoard ? '🙈 Hidden from the board' : '👀 Show me on the board'}
            on={!me.hideFromBoard}
            onPress={() => store.setBoardPrefs({ hideFromBoard: !me.hideFromBoard })}
          />
        </View>
        <Text style={T.sub}>
          {store.live ? `Only first names are shown, and only to the class of ${me.classYear} on ROOMIE.` : 'Only first names and last initials are shown, and only to seniors at the 3 high schools.'}
        </Text>
      </View>
    </Card>
  );
}
