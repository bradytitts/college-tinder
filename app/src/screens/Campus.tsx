import React, { useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { BUSINESS_PAGE, DEALS, LISTINGS } from '../data/local';
import { AREAS, COLLEGE_AREA, schoolDisplayName } from '../data/schools';
import { INVITE_BASE_URL } from '../lib/invite';
import { monthLabel, monthOptions } from '../lib/pool';
import { useStore } from '../lib/store';
import { Button, C, Card, Chip, Field, T } from '../ui';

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
  const store = useStore();
  const area = (me!.schoolId && COLLEGE_AREA[me!.schoolId]) || me!.area || AREAS[0];
  const [askLead, setAskLead] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [subPrice, setSubPrice] = useState('');
  const [subFrom, setSubFrom] = useState<string | null>(null);
  const [subNote, setSubNote] = useState('');
  const subs = store.subleases.filter((x) => x.area === area);
  const deals = DEALS.filter((d) => (d.area === '*' || d.area === area) && !(store.live && d.business.startsWith('Sample')));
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

      {/* Local businesses pay to be listed here. */}
      <Text style={[T.h2, { marginTop: 10, marginBottom: 10 }]}>Local deals</Text>
      {/* Live: sample businesses are hidden. Real ones go in src/data/local.ts once they pay (partners page). */}
      {deals.length === 0 && (
        <Card>
          <Text style={T.sub}>No deals in {area} yet. Local businesses can list one on the partners page.</Text>
        </Card>
      )}
      {deals.map((d) => (
        <Card key={d.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 30, marginRight: 12 }}>{d.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[T.sub, { fontSize: 11, color: C.gold }]}>SPONSORED</Text>
              <Text style={T.h3}>{d.business}</Text>
              <Text style={T.sub}>{d.offer}</Text>
            </View>
            <View style={{ borderWidth: 1, borderColor: C.gold, borderStyle: 'dashed', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 }}>
              <Text style={{ color: C.gold, fontWeight: '800' }}>{d.code}</Text>
            </View>
          </View>
        </Card>
      ))}

      {/* Next year's housing: apartment leads (property managers pay per lead) and subleases. */}
      <Text style={[T.h2, { marginTop: 10, marginBottom: 4 }]}>Next year’s housing</Text>
      <Text style={[T.sub, { marginBottom: 10 }]}>Most students move off campus sophomore year. Start your search in {area}.</Text>

      <Card style={{ borderColor: C.brand }}>
        <Text style={T.h3}>🏢 Find roommates for next year</Text>
        <Text style={[T.sub, { marginVertical: 6 }]}>Switch back to Housing mode and match with people looking for an apartment in {area}.</Text>
        <Button title="Start apartment matching" onPress={() => store.planNextYear(area)} />
      </Card>

      {LISTINGS.filter((l) => !store.live || !l.name.startsWith('Sample')).map((l) => {
        const sent = store.leads.some((x) => x.listingId === l.id);
        return (
          <Card key={l.id}>
            <Text style={[T.sub, { fontSize: 11, color: C.gold }]}>FEATURED</Text>
            <Text style={T.h3}>{l.name}</Text>
            <Text style={T.sub}>
              {l.beds} · {l.price}
            </Text>
            <Text style={[T.sub, { marginBottom: 8 }]}>{l.perks}</Text>
            {sent ? (
              <Text style={{ color: C.good, fontWeight: '700' }}>✓ Request sent. They’ll text you.</Text>
            ) : askLead === l.id ? (
              <>
                <Text style={[T.sub, { marginBottom: 8 }]}>
                  Share your first name and phone number with {l.name} so they can send you floor plans and prices?
                </Text>
                <View style={{ flexDirection: 'row' }}>
                  <Button title="Cancel" kind="ghost" onPress={() => setAskLead(null)} style={{ flex: 1, marginRight: 8 }} />
                  <Button title="Yes, share" onPress={() => { store.addLead(l.id); setAskLead(null); }} style={{ flex: 1 }} />
                </View>
              </>
            ) : (
              <Button title="I’m interested" kind="ghost" onPress={() => setAskLead(l.id)} />
            )}
          </Card>
        );
      })}

      <Card>
        <Text style={[T.h3, { marginBottom: 8 }]}>🔑 Subleases in {area}</Text>
        {subs.length === 0 && <Text style={[T.sub, { marginBottom: 8 }]}>No subleases posted yet.</Text>}
        {subs.map((x) => (
          <View key={x.id} style={{ borderTopWidth: 1, borderColor: C.line, paddingVertical: 8 }}>
            <Text style={T.body}>
              ${x.price}/mo · from {monthLabel(x.from)} {x.mine ? <Text style={{ color: C.gold }}>(yours)</Text> : null}
            </Text>
            <Text style={T.sub}>{x.note}</Text>
          </View>
        ))}
        {posting ? (
          <View style={{ marginTop: 8 }}>
            <Field label="Rent per month ($)" value={subPrice} onChangeText={setSubPrice} keyboardType="number-pad" placeholder="600" />
            <Text style={[T.sub, { marginBottom: 6 }]}>Available from</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {monthOptions(new Date(), 8).map((m) => (
                <Chip key={m} label={monthLabel(m)} on={subFrom === m} onPress={() => setSubFrom(m)} />
              ))}
            </View>
            <Field label="Details" value={subNote} onChangeText={setSubNote} placeholder="1 bed in a 4-bed, furnished, near campus" />
            <Button
              title="Post sublease"
              disabled={!subPrice || !subFrom || !subNote.trim()}
              onPress={() => {
                store.addSublease({ area, price: parseInt(subPrice, 10), from: subFrom!, note: subNote.trim() });
                setPosting(false);
                setSubPrice('');
                setSubFrom(null);
                setSubNote('');
              }}
            />
          </View>
        ) : (
          <Button title="Post your sublease" kind="ghost" onPress={() => setPosting(true)} style={{ marginTop: 8 }} />
        )}
      </Card>

      <Text style={[T.sub, { textAlign: 'center', marginTop: 4 }]} onPress={() => Linking.openURL(`${INVITE_BASE_URL}/${BUSINESS_PAGE}`)}>
        Own a business or apartment complex? <Text style={{ color: C.gold }}>Advertise on ROOMIE ↗</Text>
      </Text>
    </ScrollView>
  );
}
