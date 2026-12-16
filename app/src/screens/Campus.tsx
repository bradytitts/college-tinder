import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { schoolDisplayName } from '../data/schools';
import { useStore } from '../lib/store';
import { Button, C, Card, Chip, T } from '../ui';

// Campus mode: turns on automatically ~2 weeks before move-in.
// Sample content for now; real events will come from students and
// partner businesses. Bars and 21+ events must only be shown to
// ID-verified users who are 21 or older.

type Plan = { id: string; emoji: string; title: string; when: string; where: string; going: number; tag: string };

const SAMPLE: Plan[] = [
  { id: 'p1', emoji: '🍕', title: 'Dinner at the dining hall', when: 'Today · 6:00 PM', where: 'Main dining hall', going: 7, tag: 'Food' },
  { id: 'p2', emoji: '🏈', title: 'Game day tailgate meetup', when: 'Sat · 11:00 AM', where: 'Meet by the stadium', going: 23, tag: 'Game day' },
  { id: 'p3', emoji: '📚', title: 'First-week study group', when: 'Sun · 2:00 PM', where: 'Library, 2nd floor', going: 5, tag: 'Study' },
  { id: 'p4', emoji: '🎉', title: 'Club & org fair', when: 'Wed · 10:00 AM', where: 'Student union', going: 41, tag: 'School event' },
  { id: 'p5', emoji: '🏐', title: 'Pickup volleyball', when: 'Thu · 5:30 PM', where: 'Rec center', going: 9, tag: 'Sports' },
];

const TAGS = ['All', 'Food', 'Game day', 'Study', 'School event', 'Sports'];

export default function Campus() {
  const { me } = useStore();
  const place = me!.housing === 'dorm' ? schoolDisplayName(me!) : me!.area;
  const [tag, setTag] = useState('All');
  const [joined, setJoined] = useState<string[]>([]);
  const list = SAMPLE.filter((p) => tag === 'All' || p.tag === tag);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <Text style={[T.h1, { marginBottom: 2 }]}>Welcome to {place} 👋</Text>
      <Text style={[T.sub, { marginBottom: 14 }]}>Hangouts and events with people your age this week.</Text>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
        {TAGS.map((t) => (
          <Chip key={t} label={t} on={tag === t} onPress={() => setTag(t)} />
        ))}
      </View>

      {list.map((p) => {
        const isIn = joined.includes(p.id);
        return (
          <Card key={p.id}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 34, marginRight: 12 }}>{p.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={T.h3}>{p.title}</Text>
                <Text style={T.sub}>
                  {p.when} · {p.where}
                </Text>
                <Text style={[T.sub, { color: C.good }]}>{p.going + (isIn ? 1 : 0)} going</Text>
              </View>
              <Button
                title={isIn ? 'Going ✓' : 'Join'}
                kind={isIn ? 'ghost' : 'primary'}
                onPress={() => setJoined((j) => (isIn ? j.filter((x) => x !== p.id) : [...j, p.id]))}
                style={{ paddingVertical: 8, paddingHorizontal: 14 }}
              />
            </View>
          </Card>
        );
      })}

      <Card style={{ borderColor: C.gold }}>
        <Text style={[T.h3, { color: C.gold }]}>Coming soon</Text>
        <Text style={T.sub}>Create your own hangout, floor group chats, and local deals from places near campus.</Text>
      </Card>
    </ScrollView>
  );
}
