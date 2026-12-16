import React from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { getCollege } from '../data/schools';
import { daysUntil } from '../lib/season';
import { useStore } from '../lib/store';
import { Button, C, Card, T } from '../ui';

const fmt = (iso: string) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export default function School() {
  const { me } = useStore();
  const c = getCollege(me!.collegeId)!;
  const upcoming = c.deadlines.filter((d) => daysUntil(d.date) >= 0);
  const next = upcoming[0];

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <View style={{ backgroundColor: c.color, borderRadius: 18, padding: 18, marginBottom: 14 }}>
        <Text style={{ color: '#fff', fontSize: 24, fontWeight: '800' }}>{c.name}</Text>
        <Text style={{ color: 'rgba(255,255,255,0.85)', marginTop: 2 }}>{c.city}</Text>
      </View>

      {next && (
        <Card style={{ borderLeftWidth: 5, borderLeftColor: C.brand }}>
          <Text style={T.sub}>NEXT DEADLINE</Text>
          <Text style={[T.h2, { marginVertical: 4 }]}>{next.label}</Text>
          <Text style={[T.body, { color: C.brand, fontWeight: '700' }]}>
            {daysUntil(next.date) === 0 ? 'Today!' : `${daysUntil(next.date)} days`} · {fmt(next.date)}
          </Text>
          {!next.verified && <Text style={[T.sub, { marginTop: 4 }]}>Estimated from last year's dates. Check the portal.</Text>}
        </Card>
      )}

      <Button title={`Open ${c.shortName} housing portal ↗`} onPress={() => Linking.openURL(c.portalUrl)} style={{ marginBottom: 14 }} />

      <Card>
        <Text style={[T.h3, { marginBottom: 6 }]}>How roommates work at {c.shortName}</Text>
        <Text style={T.body}>{c.howItWorks}</Text>
        {c.roommateInfoUrl && (
          <Text style={[T.body, { color: C.brand, marginTop: 8 }]} onPress={() => Linking.openURL(c.roommateInfoUrl!)}>
            Official roommate info ↗
          </Text>
        )}
      </Card>

      <Card>
        <Text style={[T.h3, { marginBottom: 10 }]}>Key dates</Text>
        {c.deadlines.map((d) => {
          const days = daysUntil(d.date);
          const past = days < 0;
          return (
            <View key={d.label} style={{ flexDirection: 'row', marginBottom: 10, opacity: past ? 0.45 : 1 }}>
              <Text style={{ width: 96, fontWeight: '700', color: C.text }}>{fmt(d.date)}</Text>
              <View style={{ flex: 1 }}>
                <Text style={T.body}>{d.label}</Text>
                <Text style={T.sub}>
                  {past ? 'Passed' : days === 0 ? 'Today' : `In ${days} days`}
                  {d.verified ? '' : ' · estimated'}
                </Text>
              </View>
            </View>
          );
        })}
      </Card>

      <Card>
        <Text style={[T.h3, { marginBottom: 8 }]}>Your dorm picks</Text>
        {me!.dorms.map((d, i) => (
          <Text key={d} style={T.body}>
            {i + 1}. {d}
          </Text>
        ))}
      </Card>

      <Text style={[T.sub, { textAlign: 'center' }]}>Questions? {c.contact}</Text>
    </ScrollView>
  );
}
