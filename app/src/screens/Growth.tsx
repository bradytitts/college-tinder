import React from 'react';
import { Share, Text, View } from 'react-native';
import { schoolDisplayName } from '../data/schools';
import { inviteLink } from '../lib/invite';
import { inviteCode, useStore } from '../lib/store';
import { Button, C, Card, Chip, T } from '../ui';

// Growth comes first: the app is only useful when lots of classmates are on
// it. This card shows how many are already here and makes inviting the
// senior group chat one tap. Counts are real in live mode (demo profiles in the demo);
// with a backend they'd be real totals per high school and college.

export default function ClassCard() {
  const store = useStore();
  const me = store.me!;
  const everyone = store.profiles;
  // Live: counted from the class board (everyone on ROOMIE in my class year, me included).
  const board = store.live ? store.classBoard ?? [] : null;
  const fromMyHs = board
    ? Math.max(1, board.filter((r) => r.highSchool === me.highSchool).length)
    : everyone.filter((p) => p.highSchool === me.highSchool && p.classYear === me.classYear).length + 1;
  const sameSchool = !me.schoolId ? 0 : board ? Math.max(1, board.filter((r) => r.headedTo === me.schoolId).length) : everyone.filter((p) => p.schoolId === me.schoolId).length + 1;
  const hsShort = me.highSchool.replace(' High School', '');
  const link = inviteLink(inviteCode(me));

  const inviteGroupChat = async () => {
    try {
      await Share.share({
        message: `Seniors 🏠 Finding a college roommate (or apartment roommates) on ROOMIE. ${hsShort} class of ${me.classYear} is on it, join here: ${link}`,
      });
    } catch {
      // Share sheet closed.
    }
  };

  return (
    <Card style={{ borderColor: C.brand }}>
      <Text style={[T.h3, { marginBottom: 10 }]}>Your class on ROOMIE</Text>
      <View style={{ flexDirection: 'row', marginBottom: 12 }}>
        <Stat n={fromMyHs} label={`${hsShort} '${String(me.classYear).slice(-2)}`} />
        {sameSchool > 0 && <Stat n={sameSchool} label={`going to ${schoolDisplayName(me)}`} />}
      </View>
      <Text style={[T.sub, { marginBottom: 10 }]}>More classmates = better matches. The fastest way is your senior group chat.</Text>
      <Button title="💬 Invite your senior group chat" onPress={inviteGroupChat} style={{ marginBottom: 10 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
        <Chip
          label={store.ambassador ? `✓ ${hsShort} ambassador` : `⭐ Be the ${hsShort} ambassador`}
          on={store.ambassador}
          onPress={() => store.setAmbassador(!store.ambassador)}
        />
      </View>
      {store.ambassador && (
        <Text style={[T.sub, { color: C.gold }]}>
          Thanks! Ambassadors get Roomie+ free for posting about ROOMIE and sharing it with their class. We’ll reach out.
        </Text>
      )}
    </Card>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ color: C.gold, fontSize: 28, fontWeight: '900' }}>{n}</Text>
      <Text style={T.sub}>{label}</Text>
    </View>
  );
}
