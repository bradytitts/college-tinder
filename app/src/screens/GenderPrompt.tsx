// Asked once of people who signed up before ROOMIE asked about gender, so
// they only see roommates who fit.
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { GENDERS, Gender, RoomWith } from '../data/demoProfiles';
import { useStore } from '../lib/store';
import { Button, C, Chip, T } from '../ui';
import { RoomWithPicker } from './Onboarding';

export default function GenderPrompt() {
  const store = useStore();
  const me = store.me!;
  const [gender, setGender] = useState<Gender | null>(null);
  const [roomWith, setRoomWith] = useState<RoomWith>('same');
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingTop: 70 }}>
      <Text style={{ color: C.gold, fontSize: 30, fontWeight: '900', letterSpacing: 3, marginBottom: 14 }}>ROOMIE</Text>
      <Text style={[T.h1, { marginBottom: 6 }]}>Quick question 👋</Text>
      <Text style={[T.sub, { marginBottom: 20 }]}>So we only show you roommates who fit. You can change who you’ll room with later in the Me tab.</Text>
      <Text style={[T.h3, { marginBottom: 8 }]}>I’m a</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
        {GENDERS.map((g) => (
          <Chip
            key={g.id}
            label={g.label}
            on={gender === g.id}
            onPress={() => {
              setGender(g.id);
              setRoomWith(g.id === 'nb' ? 'any' : 'same');
            }}
          />
        ))}
      </View>
      {gender && <RoomWithPicker gender={gender} value={roomWith} onChange={setRoomWith} housing={me.housing} />}
      <Button title="Save" disabled={!gender} onPress={() => gender && store.saveProfile({ ...me, gender, roomWith })} style={{ marginTop: 10 }} />
    </ScrollView>
  );
}
