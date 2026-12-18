import React from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { APARTMENT_SEARCH_LINKS, College, OTHER_SCHOOLS, getCollege, schoolDisplayName } from '../data/schools';
import { colorsFor } from '../data/schoolColors';
import { monthLabel } from '../lib/pool';
import { daysUntil } from '../lib/season';
import { useStore } from '../lib/store';
import { Button, C, Card, T } from '../ui';

const fmt = (iso: string) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export default function Housing() {
  const { me } = useStore();
  const college = me!.schoolId ? getCollege(me!.schoolId) : undefined;
  if (me!.housing === 'dorm' && college) return <DormGuide c={college} />;
  return <ApartmentGuide />;
}

function DormGuide({ c }: { c: College }) {
  const { me } = useStore();
  const next = c.deadlines.find((d) => daysUntil(d.date) >= 0);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <Header title={c.name} subtitle={c.city} color={c.color} />

      {next && (
        <Card style={{ borderLeftWidth: 5, borderLeftColor: C.gold }}>
          <Text style={[T.sub, { color: C.gold }]}>NEXT DEADLINE</Text>
          <Text style={[T.h2, { marginVertical: 4 }]}>{next.label}</Text>
          <Text style={[T.body, { color: C.gold, fontWeight: '700' }]}>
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
          <Text style={[T.body, { color: C.gold, marginTop: 8 }]} onPress={() => Linking.openURL(c.roommateInfoUrl!)}>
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

      {me!.dorms.length > 0 && (
        <Card>
          <Text style={[T.h3, { marginBottom: 8 }]}>Your dorm picks</Text>
          {me!.dorms.map((d, i) => (
            <Text key={d} style={T.body}>
              {i + 1}. {d}
            </Text>
          ))}
        </Card>
      )}

      <Text style={[T.sub, { textAlign: 'center' }]}>Questions? {c.contact}</Text>
    </ScrollView>
  );
}

function ApartmentGuide() {
  const { me } = useStore();
  const p = me!;
  const college = p.schoolId ? getCollege(p.schoolId) : undefined;
  const other = p.schoolId ? OTHER_SCHOOLS.find((o) => o.id === p.schoolId) : undefined;
  const moveInDays = p.moveIn ? daysUntil(`${p.moveIn}-01`) : null;
  const isDormUnlisted = p.housing === 'dorm';

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <Header
        title={isDormUnlisted ? schoolDisplayName(p) : `Apartments in ${p.area}`}
        subtitle={isDormUnlisted ? (p.schoolPlace ? `${p.schoolPlace} · dorm details coming soon` : 'Dorm details coming soon') : `${schoolDisplayName(p)} · up to $${p.budget}/mo`}
        color={college?.color ?? colorsFor(p.schoolId)?.primary ?? C.brandDark}
      />

      {moveInDays !== null && p.moveIn && (
        <Card style={{ borderLeftWidth: 5, borderLeftColor: C.gold }}>
          <Text style={[T.sub, { color: C.gold }]}>YOUR MOVE-IN</Text>
          <Text style={[T.h2, { marginVertical: 4 }]}>{monthLabel(p.moveIn)}</Text>
          <Text style={T.sub}>
            {moveInDays > 0 ? `About ${moveInDays} days away. ` : ''}Most leases are signed 1–2 months before move-in, so start touring with your
            roommates early.
          </Text>
        </Card>
      )}

      {isDormUnlisted && (
        <Card>
          <Text style={T.body}>
            We don’t have dorm lists and dates for {schoolDisplayName(p)} yet. Use the buttons below to find the housing site and the roommate request deadline. You still match with everyone going there.
          </Text>
        </Card>
      )}

      {college && (
        <Button title={`${college.shortName} housing site ↗`} kind="ghost" onPress={() => Linking.openURL(college.portalUrl)} style={{ marginBottom: 10 }} />
      )}
      {other && (
        <Button title={`${other.name} website ↗`} kind="ghost" onPress={() => Linking.openURL(other.url)} style={{ marginBottom: 10 }} />
      )}
      {!college && !other && p.schoolWeb && (
        <Button title={`${schoolDisplayName(p)} website ↗`} kind="ghost" onPress={() => Linking.openURL(`https://${p.schoolWeb}`)} style={{ marginBottom: 10 }} />
      )}
      {!college && !other && p.schoolId && p.path !== 'working' && (
        <Button
          title={`Find ${schoolDisplayName(p)} housing ↗`}
          kind="ghost"
          onPress={() =>
            Linking.openURL(
              `https://www.google.com/search?q=${encodeURIComponent(`${p.schoolWeb ? `site:${p.schoolWeb} ` : ''}${schoolDisplayName(p)} housing roommate application deadline`)}`,
            )
          }
          style={{ marginBottom: 10 }}
        />
      )}

      {!isDormUnlisted && (
        <>
          <Text style={[T.h3, { marginVertical: 8 }]}>Search apartments together</Text>
          {APARTMENT_SEARCH_LINKS.map((l) => (
            <Button key={l.url} title={`${l.label} ↗`} onPress={() => Linking.openURL(l.url)} style={{ marginBottom: 10 }} />
          ))}

          <Card>
            <Text style={[T.h3, { marginBottom: 8 }]}>Shared apartment checklist</Text>
            {[
              'Agree on a budget and how many bedrooms before you tour.',
              'Tour in person (or live video) before paying anything.',
              'Put every roommate on the lease so one person isn’t stuck with all the rent.',
              'You usually need to be 18 to sign a lease. Many landlords ask for a co-signer, often a parent.',
              'Decide how you’ll split rent, utilities, internet and groceries, and put it in writing.',
              'Read the lease: length, deposit, pets, guests, and breaking the lease early.',
            ].map((t) => (
              <Text key={t} style={[T.body, { marginBottom: 6 }]}>
                ☐ {t}
              </Text>
            ))}
          </Card>

          <Card style={{ borderColor: C.bad }}>
            <Text style={[T.h3, { marginBottom: 6, color: C.bad }]}>⚠️ Rental scam warning signs</Text>
            <Text style={T.sub}>
              • Rent that’s way cheaper than everything else nearby{'\n'}• “Landlord” is out of town and can’t show the place{'\n'}• Asks for a deposit by
              wire, Zelle, crypto or gift cards before you tour{'\n'}• Pressure to decide today
            </Text>
          </Card>
        </>
      )}
    </ScrollView>
  );
}

function Header({ title, subtitle, color }: { title: string; subtitle: string; color: string }) {
  return (
    <View style={{ backgroundColor: color, borderRadius: 18, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: C.gold }}>
      <Text style={{ color: '#fff', fontSize: 24, fontWeight: '800' }}>{title}</Text>
      <Text style={{ color: 'rgba(255,255,255,0.85)', marginTop: 2 }}>{subtitle}</Text>
    </View>
  );
}
