import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { getCollege } from '../data/schools';
import { compatibility } from '../lib/compat';
import { inPool } from '../lib/pool';
import { useStore } from '../lib/store';
import { Avatar, Button, C, Card, T } from '../ui';
import { ProfileCard } from './Swipe';

export default function Matches({
  openId,
  setOpenId,
  openPaywall,
  openShare,
  openChecklist,
}: {
  openId: string | null;
  setOpenId: (id: string | null) => void;
  openPaywall: () => void;
  openShare: (id: string) => void;
  openChecklist: (id: string) => void;
}) {
  const store = useStore();
  const me = store.me!;
  const matches = store.matches.map((id) => store.profiles.find((p) => p.id === id)!).filter(Boolean);
  const likedYou = store.profiles.filter(
    (p) => p.likesYou && inPool(me, p) && !store.swipes[p.id],
  );

  if (openId)
    return <Chat id={openId} onBack={() => setOpenId(null)} onShare={() => openShare(openId)} onChecklist={() => openChecklist(openId)} />;

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={[T.h2, { marginBottom: 10 }]}>Liked you</Text>
      <Card>
        {likedYou.length === 0 ? (
          <Text style={T.sub}>No new likes yet. Keep your profile fresh!</Text>
        ) : store.premium ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {likedYou.map((p) => (
              <View key={p.id} style={{ alignItems: 'center', marginRight: 14 }}>
                <Avatar name={p.name} color={(getCollege(p.schoolId ?? '')?.color ?? C.brandDark)} size={56} />
                <Text style={[T.sub, { marginTop: 4 }]}>{p.name}</Text>
              </View>
            ))}
          </ScrollView>
        ) : (
          <Pressable onPress={openPaywall} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
              <Text style={{ color: C.onGold, fontWeight: '800', fontSize: 20 }}>{likedYou.length}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={T.h3}>{likedYou.length} people liked you</Text>
              <Text style={T.sub}>See who with Roomie+ →</Text>
            </View>
          </Pressable>
        )}
      </Card>

      <Text style={[T.h2, { marginBottom: 10 }]}>Matches</Text>
      {matches.length === 0 && (
        <Card>
          <Text style={T.sub}>When you and someone both swipe right, they show up here and you can chat.</Text>
        </Card>
      )}
      {matches.map((p) => {
        const msgs = store.messages[p.id] ?? [];
        const last = msgs[msgs.length - 1];
        return (
          <Pressable key={p.id} onPress={() => setOpenId(p.id)}>
            <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Avatar name={p.name} color={(getCollege(p.schoolId ?? '')?.color ?? C.brandDark)} size={52} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={T.h3}>
                  {p.name} · {compatibility(me.answers, p.answers)}%
                </Text>
                <Text style={T.sub} numberOfLines={1}>
                  {last ? last.text : 'Say hi 👋'}
                </Text>
              </View>
            </Card>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function Chat({ id, onBack, onShare, onChecklist }: { id: string; onBack: () => void; onShare: () => void; onChecklist: () => void }) {
  const store = useStore();
  const p = store.profiles.find((x) => x.id === id)!;
  const msgs = store.messages[id] ?? [];
  const [text, setText] = useState('');
  const [confirmShare, setConfirmShare] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [safety, setSafety] = useState(false);
  const alreadyShared = msgs.some((m) => m.kind === 'phone');

  const send = () => {
    if (!text.trim()) return;
    store.sendMessage(id, text.trim());
    setText('');
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderColor: C.line, backgroundColor: C.card }}>
        <Pressable onPress={onBack} style={{ padding: 6, marginRight: 6 }}>
          <Text style={{ fontSize: 22 }}>‹</Text>
        </Pressable>
        <Avatar name={p.name} color={(getCollege(p.schoolId ?? '')?.color ?? C.brandDark)} size={36} />
        <Pressable onPress={() => setShowProfile(!showProfile)} style={{ flex: 1, marginLeft: 10 }}>
          <Text style={T.h3}>{p.name}</Text>
          <Text style={T.sub}>{showProfile ? 'Hide profile' : 'View profile'}</Text>
        </Pressable>
        {p.instagram && (
          <Pressable onPress={() => Linking.openURL(`https://instagram.com/${p.instagram}`)}>
            <Text style={[T.sub, { color: C.gold }]}>@{p.instagram}</Text>
          </Pressable>
        )}
        <Pressable onPress={onChecklist} style={{ padding: 6, marginLeft: 8 }} accessibilityLabel="Who's bringing what">
          <Text style={{ fontSize: 18 }}>🛒</Text>
        </Pressable>
        <Pressable onPress={onShare} style={{ padding: 6, marginLeft: 4 }} accessibilityLabel="Post our match">
          <Text style={{ fontSize: 18 }}>📸</Text>
        </Pressable>
        <Pressable onPress={() => setSafety(!safety)} style={{ padding: 6, marginLeft: 8 }} accessibilityLabel="Report or block">
          <Text style={{ fontSize: 18, color: C.sub }}>⋯</Text>
        </Pressable>
      </View>

      {safety && (
        <Card style={{ margin: 12, marginBottom: 0 }}>
          <Text style={[T.h3, { marginBottom: 8 }]}>Report or block {p.name}</Text>
          {['Fake profile or scam', 'Asked me for money', 'Harassment or inappropriate', 'Just block'].map((r) => (
            <Button
              key={r}
              title={r}
              kind="ghost"
              style={{ marginBottom: 8 }}
              onPress={() => {
                store.blockAndReport(id, r === 'Just block' ? null : r);
                onBack();
              }}
            />
          ))}
          <Text style={T.sub}>They won’t be told. Reports are reviewed by our team.</Text>
        </Card>
      )}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 14 }}>
        {p.housing === 'dorm' && (store.checklists[id] === undefined || Object.keys(store.checklists[id]).length === 0) && (
          <Pressable onPress={onChecklist}>
            <Card style={{ borderColor: C.gold }}>
              <Text style={T.h3}>🛒 Plan who’s bringing what</Text>
              <Text style={T.sub}>Don’t end up with two mini fridges. Split the list with {p.name} and send yours to your parents.</Text>
            </Card>
          </Pressable>
        )}
        {showProfile && <ProfileCard profile={p} score={compatibility(store.me!.answers, p.answers)} />}
        {msgs.map((m, i) => (
          <View
            key={i}
            style={{
              alignSelf: m.from === 'me' ? 'flex-end' : 'flex-start',
              backgroundColor: m.kind === 'phone' ? C.good : m.from === 'me' ? C.brand : C.card,
              borderRadius: 16,
              paddingVertical: 8,
              paddingHorizontal: 12,
              marginBottom: 8,
              maxWidth: '80%',
            }}
          >
            <Text style={{ color: m.from === 'me' ? '#fff' : C.text, fontSize: 15 }}>
              {m.kind === 'phone' ? '📱 ' : ''}
              {m.text}
            </Text>
          </View>
        ))}
      </ScrollView>

      {confirmShare && (
        <Card style={{ margin: 12, marginBottom: 0 }}>
          <Text style={[T.body, { marginBottom: 10 }]}>
            Share your number ({store.me!.phone}) with {p.name}? Only do this with people you trust. Never send money, deposits or gift cards to
            someone you met online.
          </Text>
          <View style={{ flexDirection: 'row' }}>
            <Button title="Cancel" kind="ghost" onPress={() => setConfirmShare(false)} style={{ flex: 1, marginRight: 8 }} />
            <Button title="Share" onPress={() => { store.sharePhone(id); setConfirmShare(false); }} style={{ flex: 1 }} />
          </View>
        </Card>
      )}

      <View style={{ padding: 12, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.card }}>
        {!alreadyShared && !confirmShare && (
          <Pressable onPress={() => setConfirmShare(true)} style={{ marginBottom: 8 }}>
            <Text style={{ color: C.good, fontWeight: '700' }}>📱 Share my number</Text>
          </Pressable>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={send}
            placeholder={`Message ${p.name}`}
            placeholderTextColor="#A8A2AD"
            style={{ flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, marginRight: 8 }}
          />
          <Button title="Send" onPress={send} style={{ paddingVertical: 10 }} />
        </View>
      </View>
    </View>
  );
}
