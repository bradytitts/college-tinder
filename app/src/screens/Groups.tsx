import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Profile } from '../data/demoProfiles';
import { GROUP_SIZES, OpenGroup } from '../data/groups';
import { getCollege } from '../data/schools';
import { Answers } from '../data/quiz';
import { compatibility } from '../lib/compat';
import { inPool } from '../lib/pool';
import { termLabel } from '../lib/season';
import { Group, PRICE_BOOST, groupKey, useStore } from '../lib/store';
import { Avatar, Button, C, Card, Chip, Field, T } from '../ui';
import AgreementScreen, { agreementStatus } from './Agreement';
import { itemsFor } from '../data/agreement';

// 👥 Group mode: suites and shared apartments for 3–6 people.
// Start a group from your matches or join one that's looking, invite people
// who fit everyone (not just you), then chat, sign a group agreement and
// boost the group before a deadline.

/** Average fit of a candidate with everyone already in the group. */
export function fitWith(candidate: Answers, group: Answers[]): number {
  if (group.length === 0) return 0;
  return Math.round(group.reduce((sum, a) => sum + compatibility(candidate, a), 0) / group.length);
}

/** Average fit across every pair in the group. */
export function groupFit(all: Answers[]): number {
  const scores: number[] = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) scores.push(compatibility(all[i], all[j]));
  return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
}

const verified = (p: Profile) => p.badges.phone && (p.badges.school || p.badges.id);
const colorOf = (p: Profile) => getCollege(p.schoolId ?? '')?.color ?? C.brandDark;

export default function GroupsView({ openPaywall }: { openPaywall: () => void }) {
  const store = useStore();
  const [chatOpen, setChatOpen] = useState(false);
  const [agreementOpen, setAgreementOpen] = useState(false);
  const g = store.group;
  if (g && chatOpen) return <GroupChat group={g} onBack={() => setChatOpen(false)} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4 }}>
      {g ? (
        <MyGroup group={g} openChat={() => setChatOpen(true)} openAgreement={() => setAgreementOpen(true)} openPaywall={openPaywall} />
      ) : (
        <>
          <GroupInvites />
          <StartGroup />
          <OpenGroups />
        </>
      )}
      {g && agreementOpen && (
        <AgreementScreen
          agreementKey={groupKey(g)}
          people={[{ id: 'me', name: 'You', answers: store.me!.answers }, ...membersOf(g, store.profiles).map((p) => ({ id: p.id, name: p.name, answers: p.answers }))]}
          housing={g.housing}
          title={g.name}
          onClose={() => setAgreementOpen(false)}
        />
      )}
    </ScrollView>
  );
}

const membersOf = (g: { members: string[] }, profiles: Profile[]) =>
  g.members.map((id) => profiles.find((p) => p.id === id)).filter((p): p is Profile => !!p);

// Live: groups that invited me.
function GroupInvites() {
  const store = useStore();
  if (!store.groupInvites.length) return null;
  return (
    <>
      {store.groupInvites.map((inv) => (
        <Card key={inv.id} style={{ borderColor: C.gold }}>
          <Text style={[T.h3, { color: C.gold }]}>📩 You’re invited to {inv.name}</Text>
          <Text style={[T.sub, { marginVertical: 6 }]}>
            {inv.members.map((p) => p.name).join(', ')} · {inv.members.length}/{inv.size} people · you’d fit {fitWith(store.me!.answers, inv.members.map((m) => m.answers))}%
          </Text>
          <View style={{ flexDirection: 'row' }}>
            <Button title="Join" onPress={() => store.answerGroupInvite(inv.id, true)} style={{ flex: 1, marginRight: 8 }} />
            <Button title="No thanks" kind="ghost" onPress={() => store.answerGroupInvite(inv.id, false)} style={{ flex: 1 }} />
          </View>
        </Card>
      ))}
    </>
  );
}

function StartGroup() {
  const store = useStore();
  const me = store.me!;
  const matches = store.matches.map((id) => store.profiles.find((p) => p.id === id)).filter((p): p is Profile => !!p);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(`${me.name}’s ${me.housing === 'dorm' ? 'suite' : 'apartment'}`);
  const [size, setSize] = useState(4);
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (id: string) =>
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length + 1 < size ? [...cur, id] : cur));

  return (
    <Card style={{ borderColor: C.brand }}>
      <Text style={T.h2}>👥 Living with 3–6 people?</Text>
      <Text style={[T.sub, { marginTop: 4, marginBottom: 10 }]}>
        Suites and shared apartments go better when everyone fits, not just two of you. Start a group from your matches, or join one below.
      </Text>
      {!open ? (
        <Button title="➕ Start a group" onPress={() => setOpen(true)} />
      ) : (
        <>
          <Field label="Group name" value={name} onChangeText={setName} />
          <Text style={[T.h3, { marginBottom: 6 }]}>How many people total?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
            {GROUP_SIZES.map((n) => (
              <Chip key={n} label={`${n}`} on={size === n} onPress={() => { setSize(n); setPicked((cur) => cur.slice(0, n - 1)); }} />
            ))}
          </View>
          <Text style={[T.h3, { marginBottom: 6 }]}>Add your matches (optional)</Text>
          {matches.length === 0 ? (
            <Text style={[T.sub, { marginBottom: 10 }]}>No matches yet. You can invite people after you create the group.</Text>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
              {matches.map((p) => (
                <Chip key={p.id} label={`${picked.includes(p.id) ? '✓ ' : ''}${p.name}`} on={picked.includes(p.id)} onPress={() => toggle(p.id)} />
              ))}
            </View>
          )}
          <Button
            title={`Create ${name.trim() || 'group'} (${picked.length + 1}/${size})`}
            kind="gold"
            onPress={() => name.trim() && store.createGroup({ name: name.trim(), size, members: picked })}
          />
        </>
      )}
    </Card>
  );
}

function OpenGroups() {
  const store = useStore();
  const me = store.me!;
  // Live: the server already picked groups in my pool.
  const groups = store.live ? store.openGroups : store.openGroups.filter((og) => {
    if (og.housing !== me.housing || og.members.some((id) => store.blocked.includes(id))) return false;
    if (og.housing === 'dorm') return og.schoolId === me.schoolId && !!me.term && !!og.term && termLabel(og.term) === termLabel(me.term);
    return og.area === me.area;
  });
  const where = me.housing === 'dorm' ? `${getCollege(me.schoolId ?? '')?.shortName ?? 'your school'}${me.term ? `, ${termLabel(me.term)}` : ''}` : me.area ?? 'your area';
  return (
    <>
      <Text style={[T.h2, { marginBottom: 10 }]}>Groups looking for people</Text>
      <Text style={[T.sub, { marginTop: -6, marginBottom: 10 }]}>{where}</Text>
      {groups.length === 0 && (
        <Card>
          <Text style={T.sub}>No open groups here yet. Start one and list it, so others can find you.</Text>
        </Card>
      )}
      {groups.map((og) => (
        <OpenGroupCard key={og.id} og={og} />
      ))}
    </>
  );
}

function OpenGroupCard({ og }: { og: OpenGroup }) {
  const store = useStore();
  const members = membersOf(og, store.profiles);
  const fit = fitWith(store.me!.answers, members.map((m) => m.answers));
  const requested = store.joinRequests.includes(og.id);
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={[T.h3, { flex: 1 }]}>{og.name}</Text>
        <Text style={{ color: C.gold, fontWeight: '900' }}>You’d fit {fit}%</Text>
      </View>
      <Text style={[T.sub, { marginTop: 2 }]}>
        {members.length}/{og.size} people · {og.size - members.length} {og.size - members.length === 1 ? 'spot' : 'spots'} open
      </Text>
      {og.blurb ? <Text style={[T.body, { marginVertical: 8 }]}>{og.blurb}</Text> : <View style={{ height: 8 }} />}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 }}>
        {members.map((p) => (
          <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 14, marginBottom: 4 }}>
            <Avatar name={p.name} color={colorOf(p)} size={30} />
            <Text style={[T.body, { marginLeft: 6 }]}>{p.name}{verified(p) ? <Text style={{ color: C.gold }}> ✓</Text> : null}</Text>
          </View>
        ))}
      </View>
      {store.group ? (
        <Text style={T.sub}>Leave your group to join this one.</Text>
      ) : requested ? (
        <>
          <Text style={[T.body, { color: C.good, fontWeight: '700' }]}>Request sent ✓ They’ll see your profile and fit score.</Text>
          {!store.live && (
            <Pressable onPress={() => store.acceptJoinDemo(og)}>
              <Text style={[T.sub, { marginTop: 8, textDecorationLine: 'underline' }]}>(Demo) They accept</Text>
            </Pressable>
          )}
        </>
      ) : (
        <Button title="🙋 Ask to join" kind="ghost" onPress={() => store.requestJoin(og.id)} />
      )}
    </Card>
  );
}

function MyGroup({ group: g, openChat, openAgreement, openPaywall }: { group: Group; openChat: () => void; openAgreement: () => void; openPaywall: () => void }) {
  const store = useStore();
  const me = store.me!;
  const [note, setNote] = useState('');
  const members = membersOf(g, store.profiles);
  const allAnswers = [me.answers, ...members.map((m) => m.answers)];
  const fit = groupFit(allAnswers);
  const count = members.length + 1;
  const spots = Math.max(0, g.size - count);
  const boosted = store.boostedUntil > Date.now();
  const people = [{ id: 'me', name: 'You', answers: me.answers }, ...members.map((p) => ({ id: p.id, name: p.name, answers: p.answers }))];
  const agr = agreementStatus(store.agreements[groupKey(g)], itemsFor(g.housing), people);

  const suggestions = useMemo(
    () =>
      store.profiles
        .filter((p) => inPool(me, p) && !g.members.includes(p.id) && !g.invited.includes(p.id))
        .map((p) => ({ p, fit: fitWith(p.answers, allAnswers) }))
        .sort((a, b) => b.fit - a.fit)
        .slice(0, 5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store.profiles, g.members, g.invited, me],
  );
  const invited = g.invited.map((id) => store.profiles.find((p) => p.id === id)).filter((p): p is Profile => !!p);

  return (
    <>
      <Card style={{ borderColor: C.gold }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[T.h2, { flex: 1 }]}>👥 {g.name}</Text>
          <Text style={{ color: C.gold, fontWeight: '900', fontSize: 18 }}>{fit}% fit</Text>
        </View>
        <Text style={[T.sub, { marginTop: 2, marginBottom: 10 }]}>
          {count}/{g.size} people · {spots === 0 ? 'full 🎉' : `${spots} ${spots === 1 ? 'spot' : 'spots'} open`}
        </Text>
        <MemberRow name="You" color={C.brand} badge={store.isVerified} />
        {members.map((p) => (
          <MemberRow key={p.id} name={p.name} color={colorOf(p)} badge={verified(p)} score={compatibility(me.answers, p.answers)} />
        ))}
        {invited.length > 0 && <Text style={[T.sub, { marginTop: 6 }]}>Invited, waiting: {invited.map((p) => p.name).join(', ')}</Text>}
        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          <Button title="💬 Group chat" onPress={openChat} style={{ flex: 1, marginRight: 8 }} />
          <Button title={agr.allSigned ? '📝 Signed ✓' : `📝 Agreement ${agr.decided}/${agr.total}`} kind="ghost" onPress={openAgreement} style={{ flex: 1 }} />
        </View>
      </Card>

      {store.groupRequests.map((p) => (
        <Card key={p.id} style={{ borderColor: C.gold }}>
          <Text style={[T.h3, { color: C.gold }]}>🙋 {p.name} wants to join</Text>
          <Text style={[T.sub, { marginVertical: 6 }]}>
            {fitWith(p.answers, allAnswers)}% group fit · {p.focus}
            {p.bio ? `\n“${p.bio}”` : ''}
          </Text>
          {spots > 0 ? (
            <View style={{ flexDirection: 'row' }}>
              <Button title="Accept" onPress={() => store.answerGroupRequest(p.id, true)} style={{ flex: 1, marginRight: 8 }} />
              <Button title="Decline" kind="ghost" onPress={() => store.answerGroupRequest(p.id, false)} style={{ flex: 1 }} />
            </View>
          ) : (
            <Button title="Group is full · Decline" kind="ghost" onPress={() => store.answerGroupRequest(p.id, false)} />
          )}
        </Card>
      ))}

      {spots > 0 && (
        <>
          <Card>
            <Text style={T.h3}>🚀 Fill your spots faster</Text>
            <Text style={[T.sub, { marginVertical: 6 }]}>A boost shows your profile and your group first to everyone looking at your school for 24 hours.</Text>
            {boosted ? (
              <Text style={{ color: C.good, fontWeight: '700' }}>Group boosted ✓</Text>
            ) : (
              <Button title={`Boost our group · ${PRICE_BOOST}`} kind="gold" onPress={openPaywall} />
            )}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
              <Chip label={g.open ? '📣 Listed: others can ask to join' : '🔒 Not listed'} on={g.open} onPress={() => store.setGroupOpen(!g.open)} />
            </View>
          </Card>

          <Text style={[T.h2, { marginBottom: 4 }]}>Best fits for your group</Text>
          <Text style={[T.sub, { marginBottom: 10 }]}>Scored against everyone in the group, not just you.</Text>
          {suggestions.length === 0 && (
            <Card><Text style={T.sub}>No one new to suggest yet. Share your invite link with your class.</Text></Card>
          )}
          {suggestions.map(({ p, fit: f }) => (
            <Card key={p.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Avatar name={p.name} color={colorOf(p)} size={44} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={T.h3}>{p.name}{verified(p) ? <Text style={{ color: C.gold }}> ✓</Text> : null}</Text>
                <Text style={T.sub}>{f}% group fit · {p.focus}</Text>
              </View>
              <Button
                title="Invite"
                kind="ghost"
                onPress={() => {
                  const r = store.inviteToGroup(p.id);
                  setNote(r === 'joined' ? `${p.name} joined the group 🎉` : `Invite sent to ${p.name}.`);
                }}
              />
            </Card>
          ))}
        </>
      )}
      {note ? <Text style={[T.body, { color: C.good, fontWeight: '700', marginBottom: 10, textAlign: 'center' }]}>{note}</Text> : null}

      <Text style={[T.sub, { textAlign: 'center', marginTop: 6, textDecorationLine: 'underline' }]} onPress={store.leaveGroup}>
        Leave group
      </Text>
    </>
  );
}

function MemberRow({ name, color, badge, score }: { name: string; color: string; badge: boolean; score?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
      <Avatar name={name} color={color} size={34} />
      <Text style={[T.body, { flex: 1, marginLeft: 10, fontWeight: '600' }]}>
        {name}
        {badge ? <Text style={{ color: C.gold }}> ✓ Verified</Text> : null}
      </Text>
      {score !== undefined && <Text style={T.sub}>{score}% with you</Text>}
    </View>
  );
}

function GroupChat({ group: g, onBack }: { group: Group; onBack: () => void }) {
  const store = useStore();
  const [text, setText] = useState('');
  const key = groupKey(g);
  const msgs = store.messages[key] ?? [];
  const send = () => {
    if (!text.trim()) return;
    store.sendMessage(key, text.trim());
    setText('');
  };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderColor: C.line, backgroundColor: C.card }}>
        <Pressable onPress={onBack} style={{ padding: 6, marginRight: 6 }}>
          <Text style={{ fontSize: 22, color: C.text }}>‹</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={T.h3}>{g.name}</Text>
          <Text style={T.sub}>{g.members.length + 1} people</Text>
        </View>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 14 }}>
        {msgs.map((m, i) => (
          <View
            key={i}
            style={{
              alignSelf: m.from === 'me' ? 'flex-end' : 'flex-start',
              backgroundColor: m.kind === 'system' && m.who === 'ROOMIE' ? C.raised : m.from === 'me' ? C.brand : C.card,
              borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, marginBottom: 8, maxWidth: '85%',
            }}
          >
            {m.from === 'them' && m.who ? <Text style={{ color: C.gold, fontWeight: '700', fontSize: 12, marginBottom: 2 }}>{m.who}</Text> : null}
            <Text style={{ color: m.from === 'me' ? '#fff' : C.text, fontSize: 15 }}>{m.text}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.card }}>
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={send}
          placeholder={`Message ${g.name}`}
          placeholderTextColor="#A8A2AD"
          style={{ flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, marginRight: 8, color: C.text }}
        />
        <Button title="Send" onPress={send} style={{ paddingVertical: 10 }} />
      </View>
    </View>
  );
}
