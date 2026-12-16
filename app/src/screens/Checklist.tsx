import React from 'react';
import { Linking, Modal, ScrollView, Share, Text, View } from 'react-native';
import { CHECKLIST, Claim, OFTEN_BANNED } from '../data/checklist';
import { schoolDisplayName } from '../data/schools';
import { DISCLOSURE, amazonLink, targetLink } from '../lib/affiliate';
import { INVITE_BASE_URL } from '../lib/invite';
import { sharedDorms } from '../lib/compat';
import { useStore } from '../lib/store';
import { Button, C, Card, Chip, T } from '../ui';

// Shared "who's bringing what" list for two matched roommates, with shopping
// links (affiliate revenue) and a parent view parents can shop from.
// Demo: saved on this phone only. With a backend, both roommates see the same list.

export default function Checklist({ matchId, onClose }: { matchId: string | null; onClose: () => void }) {
  const store = useStore();
  const me = store.me;
  const them = store.profiles.find((p) => p.id === matchId);
  if (!me || !them || !matchId) return null;

  const claims = store.checklists[matchId] ?? {};
  const categories = [...new Set(CHECKLIST.map((i) => i.category))];
  const decided = CHECKLIST.filter((i) => claims[i.id]).length;
  const mine = CHECKLIST.filter((i) => claims[i.id] === 'me' || claims[i.id] === 'both' || (!i.shared && claims[i.id] !== 'skip'));
  const dorm = sharedDorms(me.dorms, them.dorms)[0] ?? me.dorms[0];

  const sendToParents = async () => {
    const params = new URLSearchParams({
      n: me.name,
      s: schoolDisplayName(me),
      ...(dorm ? { d: dorm } : {}),
      i: mine.map((i) => i.id).join(','),
    });
    const url = `${INVITE_BASE_URL}/list.html?${params.toString()}`;
    try {
      await Share.share({ message: `Here’s my dorm shopping list for ${schoolDisplayName(me)} 🛒 ${url}` });
    } catch {
      // Share sheet closed or not available.
    }
  };

  const labelFor = (c: Claim, shared: boolean) =>
    ({ me: shared ? 'Me' : 'Got it', them: them.name, both: 'Both', skip: 'Skip' })[c];

  return (
    <Modal visible={!!matchId} animationType="slide" onRequestClose={onClose}>
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 18, paddingTop: 50, paddingBottom: 40 }}>
        <Text style={[T.h1, { marginBottom: 4 }]}>Who’s bringing what 🛒</Text>
        <Text style={[T.sub, { marginBottom: 12 }]}>
          You & {them.name}
          {dorm ? ` · ${dorm}` : ''} · {decided}/{CHECKLIST.length} decided
        </Text>

        <Button title="📲 Send my list to my parents" kind="gold" onPress={sendToParents} style={{ marginBottom: 14 }} />

        {categories.map((cat) => (
          <Card key={cat}>
            <Text style={[T.h3, { marginBottom: 8, color: C.gold }]}>{cat}</Text>
            {CHECKLIST.filter((i) => i.category === cat).map((item) => {
              const claim = claims[item.id];
              const options: Claim[] = item.shared ? ['me', 'them', 'skip'] : ['me', 'skip'];
              return (
                <View key={item.id} style={{ borderTopWidth: 1, borderColor: C.line, paddingVertical: 10 }}>
                  <Text style={[T.body, { fontWeight: '600', textDecorationLine: claim === 'skip' ? 'line-through' : 'none' }]}>{item.name}</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
                    {options.map((o) => (
                      <Chip key={o} label={labelFor(o, item.shared)} on={claim === o} onPress={() => store.setClaim(matchId, item.id, o)} />
                    ))}
                  </View>
                  {claim !== 'skip' && claim !== 'them' && (
                    <View style={{ flexDirection: 'row' }}>
                      <Text style={[T.sub, { color: C.gold, marginRight: 16 }]} onPress={() => Linking.openURL(amazonLink(item.search))}>
                        Amazon ↗
                      </Text>
                      <Text style={[T.sub, { color: C.gold }]} onPress={() => Linking.openURL(targetLink(item.search))}>
                        Target ↗
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </Card>
        ))}

        <Card style={{ borderColor: C.bad }}>
          <Text style={[T.h3, { color: C.bad, marginBottom: 6 }]}>Often not allowed in dorms</Text>
          <Text style={T.sub}>
            {OFTEN_BANNED.map((b) => `• ${b}`).join('\n')}
            {'\n'}Check {schoolDisplayName(me)}’s housing rules before you buy.
          </Text>
        </Card>

        <Text style={[T.sub, { textAlign: 'center', marginBottom: 12 }]}>{DISCLOSURE}</Text>
        <Button title="Done" kind="ghost" onPress={onClose} />
      </ScrollView>
    </Modal>
  );
}
