import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import React, { useRef, useState } from 'react';
import { Modal, Platform, ScrollView, Share, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { getCollege, schoolDisplayName } from '../data/schools';
import { compatibility, sharedDorms } from '../lib/compat';
import { inviteLink, inviteLinkShort } from '../lib/invite';
import { termLabel } from '../lib/season';
import { inviteCode, useStore } from '../lib/store';
import { Avatar, Button, C, Chip, T } from '../ui';

// "We matched" card sized for Instagram / TikTok / Snapchat stories (9:16).
// Every posted card advertises the app and carries the poster's invite link,
// so people who see the story can tap through and join.
//
// Posting goes through the phone's share sheet. One-tap posting straight
// into Instagram Stories needs a Meta app ID, and Snapchat needs Snap Kit
// (Creative Kit) approval; with those, the link can be attached to the
// snap automatically. See README "Before launch".

type Theme = 'purple' | 'gold' | 'school';

export default function ShareCard({ matchId, onClose }: { matchId: string | null; onClose: () => void }) {
  const store = useStore();
  // View refs are typed differently in newer React Native; captureRef accepts the host view.
  const cardRef = useRef<React.ComponentRef<typeof View>>(null);
  const [theme, setTheme] = useState<Theme>('purple');
  const [initialsOnly, setInitialsOnly] = useState(false);
  const [status, setStatus] = useState('');
  const [tip, setTip] = useState<'instagram' | 'snapchat' | 'other' | null>(null);

  const me = store.me;
  const them = store.profiles.find((p) => p.id === matchId);
  if (!me || !them) return null;

  const college = me.schoolId ? getCollege(me.schoolId) : undefined;
  const score = compatibility(me.answers, them.answers);
  const dorm = sharedDorms(me.dorms, them.dorms)[0];
  const code = inviteCode(me);
  const nameOf = (n: string) => (initialsOnly ? `${n[0]}.` : n);
  const where =
    me.housing === 'dorm'
      ? `${schoolDisplayName(me)}${me.term ? ` · ${termLabel(me.term)}` : ''}`
      : `Apartment in ${me.area}`;

  const bg = theme === 'gold' ? C.gold : theme === 'school' ? college?.color ?? C.brandDark : '#2A0A5E';
  const fg = theme === 'gold' ? C.onGold : '#fff';
  const accent = theme === 'gold' ? '#4B1FA0' : C.gold;

  const link = inviteLink(code);
  const caption = `We matched on ROOMIE 🏠 ${where}. Find your roommate: ${link}`;

  const share = async (target: 'instagram' | 'snapchat' | 'other') => {
    setStatus('');
    setTip(target);
    try {
      // Copy the link first so it can be pasted into the story's link sticker.
      await Clipboard.setStringAsync(link);
    } catch {
      // Clipboard can fail on some browsers; the link is still printed on the card.
    }
    try {
      if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
        const uri = await captureRef(cardRef as Parameters<typeof captureRef>[0], { format: 'png', quality: 1, width: 1080, height: 1920 });
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your match' });
      } else {
        await Share.share({ message: caption });
      }
      setStatus('Link copied ✓');
    } catch {
      setStatus('Sharing isn’t available here. Screenshot the card to post it.');
    }
  };

  return (
    <Modal visible={!!matchId} animationType="slide" onRequestClose={onClose}>
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingTop: 50, alignItems: 'center' }}>
        <Text style={[T.h2, { marginBottom: 4 }]}>Post your match 📸</Text>
        <Text style={[T.sub, { marginBottom: 14, textAlign: 'center' }]}>Share it to your story. Friends who join with your code help you both.</Text>

        {/* The card that gets turned into an image */}
        <View
          ref={cardRef}
          collapsable={false}
          style={{ width: 300, height: 533, borderRadius: 24, backgroundColor: bg, padding: 24, justifyContent: 'space-between', borderWidth: 3, borderColor: accent }}
        >
          <Text style={{ color: accent, fontSize: 22, fontWeight: '900', letterSpacing: 4, textAlign: 'center' }}>ROOMIE</Text>

          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: fg, fontSize: 40, fontWeight: '900', textAlign: 'center', lineHeight: 44 }}>WE{'\n'}MATCHED</Text>
            <View style={{ flexDirection: 'row', marginVertical: 18 }}>
              <Avatar name={me.name} color={theme === 'gold' ? '#4B1FA0' : C.brand} size={76} />
              <View style={{ width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 32 }}>🤝</Text>
              </View>
              <Avatar name={them.name} color={theme === 'gold' ? '#4B1FA0' : C.brand} size={76} />
            </View>
            <Text style={{ color: fg, fontSize: 24, fontWeight: '800' }}>
              {nameOf(me.name)} & {nameOf(them.name)}
            </Text>
            <Text style={{ color: fg, opacity: 0.85, fontSize: 15, marginTop: 6, textAlign: 'center' }}>{where}</Text>
            {dorm && <Text style={{ color: fg, opacity: 0.85, fontSize: 15, marginTop: 2 }}>🏠 {dorm}</Text>}
            <View style={{ marginTop: 14, backgroundColor: accent, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6 }}>
              <Text style={{ color: theme === 'gold' ? '#fff' : C.onGold, fontWeight: '900', fontSize: 16 }}>{score}% MATCH</Text>
            </View>
          </View>

          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: fg, fontSize: 14, fontWeight: '700' }}>Find your roommate on ROOMIE</Text>
            <Text style={{ color: accent, fontSize: 17, fontWeight: '900', marginTop: 4 }}>{inviteLinkShort(code)}</Text>
            <Text style={{ color: fg, opacity: 0.7, fontSize: 12, marginTop: 2 }}>Code {code}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 16 }}>
          <Chip label="💜 Purple" on={theme === 'purple'} onPress={() => setTheme('purple')} />
          <Chip label="💛 Gold" on={theme === 'gold'} onPress={() => setTheme('gold')} />
          {college && <Chip label={`🏫 ${college.shortName} colors`} on={theme === 'school'} onPress={() => setTheme('school')} />}
          <Chip label="Initials only" on={initialsOnly} onPress={() => setInitialsOnly(!initialsOnly)} />
        </View>

        <Text style={[T.sub, { textAlign: 'center', marginVertical: 10 }]}>
          Ask {them.name} before you post. Cards never show phone numbers, last names or high schools.
        </Text>
        <View style={{ flexDirection: 'row', alignSelf: 'stretch', marginBottom: 8 }}>
          <Button title="📷 Instagram" kind="gold" onPress={() => share('instagram')} style={{ flex: 1, marginRight: 8 }} />
          <Button title="👻 Snapchat" kind="gold" onPress={() => share('snapchat')} style={{ flex: 1 }} />
        </View>
        <Button title="TikTok, texts & more" kind="ghost" onPress={() => share('other')} style={{ alignSelf: 'stretch', marginBottom: 8 }} />
        {!!status && <Text style={[T.sub, { color: C.good, marginBottom: 4, textAlign: 'center' }]}>{status}</Text>}
        {tip && (
          <View style={{ alignSelf: 'stretch', backgroundColor: C.raised, borderRadius: 14, padding: 14, marginBottom: 10 }}>
            <Text style={[T.h3, { marginBottom: 6 }]}>Make your story tappable 👆</Text>
            {tip === 'instagram' && (
              <Text style={T.sub}>
                1. Pick Instagram → Story.{'\n'}2. Tap the sticker button → <Text style={{ color: C.text, fontWeight: '700' }}>Link</Text>.{'\n'}3. Paste
                your link (it’s already copied) and post.
              </Text>
            )}
            {tip === 'snapchat' && (
              <Text style={T.sub}>
                1. Pick Snapchat.{'\n'}2. Tap the <Text style={{ color: C.text, fontWeight: '700' }}>📎 paperclip</Text> on the right.{'\n'}3. Paste your
                link (it’s already copied) and send to My Story.
              </Text>
            )}
            {tip === 'other' && <Text style={T.sub}>Your link is copied. Paste it in your caption or bio so people can join.</Text>}
            <Text style={[T.sub, { color: C.gold, marginTop: 8 }]}>{link}</Text>
          </View>
        )}
        <Button title="Close" kind="ghost" onPress={onClose} style={{ alignSelf: 'stretch' }} />
      </ScrollView>
    </Modal>
  );
}
