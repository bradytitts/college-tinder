import React from 'react';
import { Linking, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Agreement as AgreementData, AgreementItem, itemsFor, suggest } from '../data/agreement';
import { Answers, QUIZ } from '../data/quiz';
import { INVITE_BASE_URL } from '../lib/invite';
import { useStore } from '../lib/store';
import { Button, C, Card, Chip, T } from '../ui';

// 📝 Roommate agreement for a match or a group. Everyone picks how the room
// will run, then everyone signs. Any change clears the signatures.

export type Person = { id: string; name: string; answers: Answers };

const EMPTY: AgreementData = { picks: {}, notes: '', signed: {}, updatedAt: 0 };

export function agreementStatus(a: AgreementData | undefined, items: AgreementItem[], people: Person[]) {
  const decided = items.filter((i) => a?.picks[i.id] !== undefined).length;
  const signedBy = people.filter((p) => a?.signed[p.id]);
  return { decided, total: items.length, complete: decided === items.length, allSigned: signedBy.length === people.length, signedBy };
}

/** Text version used by the printable page and the parent page. */
export function agreementText(a: AgreementData, items: AgreementItem[], people: Person[]) {
  return {
    items: items.filter((i) => a.picks[i.id] !== undefined).map((i) => ({ section: i.section, prompt: i.prompt, answer: i.options[a.picks[i.id]] })),
    notes: a.notes,
    signed: people.filter((p) => a.signed[p.id]).map((p) => ({ name: p.name, at: a.signed[p.id] })),
  };
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export default function AgreementScreen({
  agreementKey,
  people,
  housing,
  title,
  onClose,
}: {
  agreementKey: string | null;
  people: Person[]; // me first (id 'me')
  housing: 'dorm' | 'apartment';
  title: string;
  onClose: () => void;
}) {
  const store = useStore();
  if (!agreementKey) return null;
  const a = store.agreements[agreementKey] ?? EMPTY;
  const items = itemsFor(housing);
  const st = agreementStatus(a, items, people);
  const sections = [...new Set(items.map((i) => i.section))];
  const others = people.filter((p) => p.id !== 'me');

  const fillSuggestions = () => {
    for (const i of items) {
      if (a.picks[i.id] !== undefined || !i.quiz) continue;
      const q = QUIZ.find((x) => x.id === i.quiz)!;
      const v = suggest(i, people.map((p) => p.answers[q.id]), q.options.length - 1);
      if (v !== undefined) store.setAgreementPick(agreementKey, i.id, v);
    }
  };

  const print = () => {
    const data = { title: title.replace(/^You\b/, store.me!.name), names: people.map((p) => (p.id === 'me' ? store.me!.name : p.name)), housing, at: Date.now(), ...agreementText(a, items, people.map((p) => (p.id === 'me' ? { ...p, name: store.me!.name } : p))) };
    Linking.openURL(`${INVITE_BASE_URL}/agreement.html#d=${toBase64Url(JSON.stringify(data))}`);
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14, paddingTop: 50, borderBottomWidth: 1, borderColor: C.line }}>
          <View style={{ flex: 1 }}>
            <Text style={T.h2}>📝 Roommate agreement</Text>
            <Text style={T.sub}>{title} · {st.decided}/{st.total} decided</Text>
          </View>
          <Button title="Done" kind="ghost" onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Card style={{ borderColor: C.gold }}>
            <Text style={T.body}>
              Most roommate fights are about sleep, guests, cleaning and sharing. Decide them now, before move-in. Many dorms have you fill
              one out with your RA anyway, so you’ll already be done.
            </Text>
            {st.decided < st.total && (
              <Button title="✨ Fill in suggestions from our quiz answers" kind="ghost" onPress={fillSuggestions} style={{ marginTop: 10 }} />
            )}
          </Card>

          {sections.map((sec) => (
            <View key={sec} style={{ marginBottom: 6 }}>
              <Text style={[T.h3, { color: C.gold, marginBottom: 8 }]}>{sec}</Text>
              {items.filter((i) => i.section === sec).map((i) => {
                const q = i.quiz ? QUIZ.find((x) => x.id === i.quiz) : undefined;
                const hint = q
                  ? people
                      .map((p) => (p.answers[q.id] !== undefined ? `${p.id === 'me' ? 'You' : p.name}: ${q.options[p.answers[q.id]]}` : null))
                      .filter(Boolean)
                      .join(' · ')
                  : '';
                return (
                  <Card key={i.id}>
                    <Text style={[T.body, { fontWeight: '700' }]}>{i.prompt}</Text>
                    {hint ? <Text style={[T.sub, { fontSize: 12, marginTop: 2 }]}>Quiz: {hint}</Text> : null}
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
                      {i.options.map((o, idx) => (
                        <Chip key={o} label={o} on={a.picks[i.id] === idx} onPress={() => store.setAgreementPick(agreementKey, i.id, idx)} />
                      ))}
                    </View>
                  </Card>
                );
              })}
            </View>
          ))}

          <Text style={[T.h3, { color: C.gold, marginBottom: 8 }]}>Anything else</Text>
          <TextInput
            value={a.notes}
            onChangeText={(t) => store.setAgreementNotes(agreementKey, t)}
            placeholder="e.g. Fridge: top shelf is mine, bottom is yours. No candles (dorm rule)."
            placeholderTextColor="#7C768A"
            multiline
            style={{ minHeight: 70, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 12, color: C.text, backgroundColor: C.card, marginBottom: 16, fontSize: 15 }}
          />

          <Card style={{ borderColor: st.allSigned ? C.good : C.brand }}>
            <Text style={T.h3}>✍️ Signatures</Text>
            {people.map((p) => (
              <View key={p.id} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                <Text style={T.body}>{p.id === 'me' ? 'You' : p.name}</Text>
                <Text style={{ color: a.signed[p.id] ? C.good : C.sub, fontWeight: '700' }}>
                  {a.signed[p.id] ? `✓ Signed ${new Date(a.signed[p.id]).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` : 'Not signed yet'}
                </Text>
              </View>
            ))}
            {!st.complete && <Text style={[T.sub, { marginTop: 10 }]}>Decide every topic to sign ({st.total - st.decided} left).</Text>}
            {st.complete && !a.signed.me && (
              <Button title="✍️ Sign the agreement" kind="gold" onPress={() => store.signAgreement(agreementKey, 'me')} style={{ marginTop: 12 }} />
            )}
            {st.complete &&
              !store.live &&
              others
                .filter((p) => !a.signed[p.id])
                .map((p) => (
                  <Pressable key={p.id} onPress={() => store.signAgreement(agreementKey, p.id)}>
                    <Text style={[T.sub, { textAlign: 'center', marginTop: 10, textDecorationLine: 'underline' }]}>(Demo) {p.name} signs</Text>
                  </Pressable>
                ))}
            {st.allSigned && <Text style={[T.body, { color: C.good, fontWeight: '700', marginTop: 10 }]}>Everyone signed 🎉</Text>}
            <Text style={[T.sub, { marginTop: 10, fontSize: 12 }]}>Changing anything clears the signatures, so everyone signs the final version.</Text>
          </Card>

          <Button title="🖨️ Print or save as PDF" kind="ghost" onPress={print} style={{ marginBottom: 8 }} />
          <Text style={[T.sub, { textAlign: 'center' }]}>Parents see it on their Parent Pass page.</Text>
        </ScrollView>
      </View>
    </Modal>
  );
}
