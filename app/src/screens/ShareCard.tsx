import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import React, { useRef, useState } from 'react';
import { Modal, Platform, ScrollView, Share, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { ROOMIE_COLORS, SCHOOL_COLORS, colorsFor, contrast, readableOn } from '../data/schoolColors';
import { schoolDisplayName } from '../data/schools';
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

// Cards default to the poster's school colors, so a Southeastern card is
// green and gold and an Alabama card is crimson and white.
type Theme = 'school' | 'flip' | 'roomie';

export default function ShareCard({ matchId, onClose }: { matchId: string | null; onClose: () => void }) {
  const store = useStore();
  // View refs are typed differently in newer React Native; captureRef accepts the host view.
  const cardRef = useRef<React.ComponentRef<typeof View>>(null);
  const myColors = colorsFor(store.me?.schoolId);
  const [theme, setTheme] = useState<Theme>(myColors ? 'school' : 'roomie');
  const [initialsOnly, setInitialsOnly] = useState(false);
  const [status, setStatus] = useState('');
  const [tip, setTip] = useState<'instagram' | 'snapchat' | 'other' | null>(null);

  const me = store.me;
  const them = store.profiles.find((p) => p.id === matchId);
  if (!me || !them) return null;

  const score = compatibility(me.answers, them.answers);
  const dorm = sharedDorms(me.dorms, them.dorms)[0];
  const code = inviteCode(me);
  const nameOf = (n: string) => (initialsOnly ? `${n[0]}.` : n);
  const where =
    me.housing === 'dorm'
      ? `${schoolDisplayName(me)}${me.term ? ` · ${termLabel(me.term)}` : ''}`
      : `Apartment in ${me.area}`;

  const pal = theme === 'roomie' || !myColors ? ROOMIE_COLORS : myColors;
  const bg = theme === 'flip' ? pal.secondary : pal.primary;
  const accentRaw = theme === 'flip' ? pal.primary : pal.secondary;
  const fg = readableOn(bg);
  // Use the second color for text only where it's readable; otherwise plain text color.
  const accent = contrast(accentRaw, bg) >= 3 ? accentRaw : fg;
  const badgeBg = contrast(accentRaw, bg) >= 1.5 ? accentRaw : fg;
  const badgeFg = readableOn(badgeBg);
  const avatarBg = readableOn(accentRaw) === '#FFFFFF' && contrast(accentRaw, bg) >= 1.5 ? accentRaw : fg === '#FFFFFF' ? 'rgba(255,255,255,0.2)' : pal.primary;
  const unlistedColors = !!me.schoolId && !myColors && !!SCHOOL_COLORS[me.schoolId];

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
          style={{ width: 300, height: 533, borderRadius: 24, backgroundColor: bg, padding: 24, justifyContent: 'space-between', borderWidth: 3, borderColor: badgeBg }}
        >
          <Text style={{ color: accent, fontSize: 22, fontWeight: '900', letterSpacing: 4, textAlign: 'center' }}>ROOMIE</Text>

          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: fg, fontSize: 40, fontWeight: '900', textAlign: 'center', lineHeight: 44 }}>WE{'\n'}MATCHED</Text>
            <View style={{ flexDirection: 'row', marginVertical: 18 }}>
              <Avatar name={me.name} color={avatarBg} size={76} />
              <View style={{ width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 32 }}>🤝</Text>
              </View>
              <Avatar name={them.name} color={avatarBg} size={76} />
            </View>
            <Text style={{ color: fg, fontSize: 24, fontWeight: '800' }}>
              {nameOf(me.name)} & {nameOf(them.name)}
            </Text>
            <Text style={{ color: fg, opacity: 0.85, fontSize: 15, marginTop: 6, textAlign: 'center' }}>{where}</Text>
            {dorm && <Text style={{ color: fg, opacity: 0.85, fontSize: 15, marginTop: 2 }}>🏠 {dorm}</Text>}
            <View style={{ marginTop: 14, backgroundColor: badgeBg, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6 }}>
              <Text style={{ color: badgeFg, fontWeight: '900', fontSize: 16 }}>{score}% MATCH</Text>
            </View>
          </View>

          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: fg, fontSize: 14, fontWeight: '700' }}>Find your roommate on ROOMIE</Text>
            <Text style={{ color: accent, fontSize: 17, fontWeight: '900', marginTop: 4 }}>{inviteLinkShort(code)}</Text>
            <Text style={{ color: fg, opacity: 0.7, fontSize: 12, marginTop: 2 }}>Code {code}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 16 }}>
          {myColors && (
            <>
              <Chip label={`🏫 ${myColors.names}`} on={theme === 'school'} onPress={() => setTheme('school')} />
              <Chip label="🔄 Flip colors" on={theme === 'flip'} onPress={() => setTheme('flip')} />
            </>
          )}
          <Chip label="💜 ROOMIE colors" on={theme === 'roomie'} onPress={() => setTheme('roomie')} />
          <Chip label="Initials only" on={initialsOnly} onPress={() => setInitialsOnly(!initialsOnly)} />
        </View>

        {unlistedColors && (
          <Text style={[T.sub, { textAlign: 'center', marginTop: 6 }]}>We don’t have {schoolDisplayName(me)}’s colors yet, so this uses ROOMIE colors.</Text>
        )}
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
