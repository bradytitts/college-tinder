import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Button, C, T } from '../ui';

// "Add to Home Screen" popup. ROOMIE is a web app, so this is how people get
// an app icon without the App Store. Shown first thing on a phone browser,
// and again from the Me tab.
//
// iPhone steps follow Safari on iOS 26 (compact layout): ••• next to the
// address bar → Share → scroll → Add to Home Screen → "Open as Web App" on →
// Add. Apple notes the label can differ by layout, so the tips below cover the
// older Share-button layout and "Edit Actions" too.

const DISMISS_KEY = 'roomie-install-dismissed';

type Device = 'iphone' | 'android' | 'inapp' | 'desktop';

function ua(): string {
  return typeof navigator === 'undefined' ? '' : navigator.userAgent || '';
}

export function isStandalone(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return true;
  const nav = navigator as Navigator & { standalone?: boolean };
  return !!nav.standalone || !!window.matchMedia?.('(display-mode: standalone)').matches;
}

export function detectDevice(): Device {
  const u = ua();
  // Instagram, Facebook, Snapchat and TikTok open links in their own browser,
  // which can't add to the Home Screen. People arriving from a story land here.
  if (/Instagram|FBAN|FBAV|Snapchat|musical_ly|BytedanceWebview|TikTok/i.test(u)) return 'inapp';
  if (/iPhone|iPad|iPod/i.test(u)) return 'iphone';
  if (/Android/i.test(u)) return 'android';
  return 'desktop';
}

/** Show the popup automatically? Phone browsers only, once, until installed. */
export function shouldAutoOffer(): boolean {
  if (Platform.OS !== 'web' || isStandalone()) return false;
  if (detectDevice() === 'desktop') return false;
  try { return localStorage.getItem(DISMISS_KEY) !== '1'; } catch { return true; }
}

// Lets other screens (the Me tab) open the guide.
let opener: (() => void) | null = null;
export const openInstallGuide = () => opener?.();
export const canInstall = () => Platform.OS === 'web' && !isStandalone();

export function InstallGate() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    opener = () => setOpen(true);
    if (shouldAutoOffer()) setOpen(true);
    return () => { opener = null; };
  }, []);
  const close = () => {
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch {}
    setOpen(false);
  };
  return <InstallPrompt visible={open} onClose={close} />;
}

export default function InstallPrompt({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const detected = detectDevice();
  const [device, setDevice] = useState<Device>(detected === 'desktop' ? 'iphone' : detected);
  const showTabs = detected !== 'inapp';
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)' }}>
        <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 40, alignItems: 'center' }}>
          <View style={{ width: '100%', maxWidth: 420, backgroundColor: C.card, borderRadius: 24, borderWidth: 1, borderColor: C.line, padding: 18 }}>
            <Text style={[T.h2, { textAlign: 'center' }]}>📲 Add ROOMIE to your Home Screen</Text>
            <Text style={[T.sub, { textAlign: 'center', marginTop: 6, marginBottom: 14 }]}>
              It opens full screen like a real app. No App Store needed, and it only takes 10 seconds.
            </Text>
            {showTabs && (
              <View style={{ flexDirection: 'row', backgroundColor: C.raised, borderRadius: 12, padding: 3, marginBottom: 14 }}>
                {(['iphone', 'android'] as const).map((d) => (
                  <Pressable key={d} onPress={() => setDevice(d)} style={{ flex: 1, paddingVertical: 8, borderRadius: 10, backgroundColor: device === d ? C.brand : 'transparent' }}>
                    <Text style={{ color: C.text, textAlign: 'center', fontWeight: '700' }}>{d === 'iphone' ? 'iPhone' : 'Android'}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {device === 'inapp' ? <InAppSteps /> : device === 'android' ? <AndroidSteps onDone={onClose} /> : <IPhoneSteps />}
            <Button title="I added it ✓" kind="gold" onPress={onClose} style={{ marginTop: 16 }} />
            <Text style={[T.sub, { textAlign: 'center', marginTop: 12, textDecorationLine: 'underline' }]} onPress={onClose}>
              Maybe later, keep going in the browser
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

// ---------- iPhone: animated walkthrough ----------

const IPHONE_STEPS = [
  <>Tap <B>•••</B> next to the address bar at the bottom</>,
  <>Tap <B>Share</B></>,
  <>Scroll down and tap <B>Add to Home Screen</B></>,
  <>Leave <B>Open as Web App</B> on, then tap <B>Add</B></>,
  <>Open ROOMIE from your Home Screen 🎉</>,
];

function IPhoneSteps() {
  const [scene, setScene] = useState(0);
  return (
    <View>
      <View style={{ alignItems: 'center' }}>
        <PhoneDemo onScene={setScene} />
      </View>
      <View style={{ marginTop: 14 }}>
        {IPHONE_STEPS.map((s, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 8, borderRadius: 10, backgroundColor: scene === i ? C.raised : 'transparent' }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: scene === i ? C.gold : C.line, marginRight: 10 }}>
              <Text style={{ color: scene === i ? C.onGold : C.text, fontWeight: '800', fontSize: 12 }}>{i + 1}</Text>
            </View>
            <Text style={[T.body, { flex: 1, color: scene === i ? C.text : C.sub }]}>{s}</Text>
          </View>
        ))}
      </View>
      <Text style={[T.sub, { marginTop: 10, fontSize: 13 }]}>
        No ••• button? Tap the Share button <Icon name="share" size={14} color={C.sub} /> instead.{'\n'}
        No “Add to Home Screen”? Scroll to the bottom of the list, tap <B>Edit Actions</B> and add it.{'\n'}
        Using Chrome on iPhone? Tap <Icon name="share" size={14} color={C.sub} /> in the address bar, then Add to Home Screen.
      </Text>
    </View>
  );
}

function B({ children }: { children: React.ReactNode }) {
  return <Text style={{ fontWeight: '800', color: C.text }}>{children}</Text>;
}

// Phone mockup geometry (points inside the screen).
const W = 236;
const H = 492;
const IOS_BLUE = '#0A84FF';
const SHEET = '#1C1C1E';
const ROW = '#2C2C2E';
const SEP = '#3A3A3C';
const TARGETS = {
  start: { x: 150, y: 330 },
  more: { x: 208, y: 453 },
  share: { x: 110, y: 262 },
  addRow: { x: 110, y: 346 },
  toggle: { x: 196, y: 196 },
  add: { x: 208, y: 64 },
};
const LIST_SCROLL = 96;

function PhoneDemo({ onScene }: { onScene: (n: number) => void }) {
  const [scene, setSceneState] = useState(0);
  const finger = useRef(new Animated.ValueXY(TARGETS.start)).current;
  const press = useRef(new Animated.Value(1)).current;
  const fingerOpacity = useRef(new Animated.Value(0)).current;
  const menu = useRef(new Animated.Value(0)).current;
  const sheet = useRef(new Animated.Value(0)).current;
  const scroll = useRef(new Animated.Value(0)).current;
  const addSheet = useRef(new Animated.Value(0)).current;
  const iconPop = useRef(new Animated.Value(0)).current;
  const highlight = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let alive = true;
    const run = (a: Animated.CompositeAnimation) => new Promise<void>((r) => a.start(() => r()));
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
    const t = (v: Animated.Value, toValue: number, duration: number, easing = Easing.out(Easing.cubic)) =>
      Animated.timing(v, { toValue, duration, easing, useNativeDriver: false });
    const move = (p: { x: number; y: number }, duration = 650) =>
      run(Animated.timing(finger, { toValue: p, duration, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }));
    const tap = async () => {
      highlight.setValue(1);
      await run(Animated.sequence([t(press, 0.72, 110), t(press, 1, 160)]));
    };
    const setScene = (n: number) => { if (alive) { setSceneState(n); onScene(n); } };

    (async () => {
      while (alive) {
        // reset
        [menu, sheet, scroll, addSheet, iconPop, highlight].forEach((v) => v.setValue(0));
        finger.setValue(TARGETS.start); press.setValue(1);
        setScene(0);
        await run(t(fingerOpacity, 1, 250));
        await wait(350);
        await move(TARGETS.more); if (!alive) break;
        await tap();
        setScene(1); highlight.setValue(0);
        await run(t(menu, 1, 260, Easing.out(Easing.back(1.2))));
        await wait(300);
        await move(TARGETS.share, 550); if (!alive) break;
        await tap();
        setScene(2); highlight.setValue(0);
        menu.setValue(0);
        await wait(30);
        await run(t(sheet, 1, 420));
        await wait(350);
        await run(t(scroll, 1, 900, Easing.inOut(Easing.cubic))); if (!alive) break;
        await move(TARGETS.addRow, 450);
        await tap();
        setScene(3); highlight.setValue(0);
        await wait(30);
        await run(t(addSheet, 1, 380));
        await wait(300);
        await move(TARGETS.toggle, 500);
        await wait(450);
        await move(TARGETS.add, 450); if (!alive) break;
        await tap();
        setScene(4); highlight.setValue(0);
        await run(t(fingerOpacity, 0, 200));
        await run(Animated.spring(iconPop, { toValue: 1, friction: 5, tension: 80, useNativeDriver: false }));
        await wait(2300);
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hl = highlight.interpolate({ inputRange: [0, 1], outputRange: ['rgba(255,255,255,0)', 'rgba(255,255,255,0.14)'] });

  return (
    <View style={{ width: W + 16, height: H + 16, borderRadius: 44, backgroundColor: '#000', borderWidth: 2, borderColor: '#3a3a3f', padding: 6 }}>
      <View style={{ width: W, height: H, borderRadius: 38, overflow: 'hidden', backgroundColor: '#000' }}>
        {scene < 4 ? <SafariPage /> : <HomeScreen pop={iconPop} />}
        <StatusBarMock dark={scene === 4} />
        {/* Dynamic Island */}
        <View style={{ position: 'absolute', top: 9, left: W / 2 - 38, width: 76, height: 22, borderRadius: 11, backgroundColor: '#000' }} />

        {scene < 2 && <SafariBar pressed={scene === 0 ? hl : undefined} />}
        {scene === 1 && <PageMenu anim={menu} pressed={hl} />}
        {(scene === 2 || scene === 3) && <ShareSheet anim={sheet} scroll={scroll} pressed={scene === 2 ? hl : undefined} />}
        {scene === 3 && <AddSheet anim={addSheet} />}
        {scene !== 4 && <View style={{ position: 'absolute', bottom: 6, left: W / 2 - 50, width: 100, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.7)' }} />}

        {/* finger */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute', width: 34, height: 34, borderRadius: 17, marginLeft: -17, marginTop: -17,
            left: finger.x, top: finger.y, opacity: fingerOpacity,
            backgroundColor: 'rgba(255,255,255,0.45)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)',
            transform: [{ scale: press }],
          }}
        />
      </View>
    </View>
  );
}

function StatusBarMock({ dark }: { dark: boolean }) {
  const col = dark ? '#fff' : '#fff';
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 26, paddingTop: 4 }}>
      <Text style={{ color: col, fontWeight: '700', fontSize: 12 }}>9:41</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Icon name="signal" size={13} color={col} />
        <Icon name="wifi" size={13} color={col} />
        <View style={{ width: 20, height: 10, borderRadius: 3, borderWidth: 1, borderColor: col, padding: 1 }}>
          <View style={{ flex: 1, backgroundColor: col, borderRadius: 1, width: '80%' }} />
        </View>
      </View>
    </View>
  );
}

// The ROOMIE website as it looks in Safari.
function SafariPage() {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: 50, paddingHorizontal: 16 }}>
      <Text style={{ color: C.gold, fontWeight: '900', letterSpacing: 3, fontSize: 15, textAlign: 'center' }}>ROOMIE</Text>
      <View style={{ marginTop: 14, height: 190, borderRadius: 16, backgroundColor: '#461D7C', padding: 12, justifyContent: 'flex-end' }}>
        <View style={{ position: 'absolute', top: 12, left: 12, width: 40, height: 40, borderRadius: 20, backgroundColor: '#FDD023' }} />
        <View style={{ width: 90, height: 10, borderRadius: 5, backgroundColor: '#fff', marginBottom: 6 }} />
        <View style={{ width: 130, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.6)' }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 14 }}>
        <View style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: C.bad }} />
        <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.brand }} />
      </View>
      <View style={{ marginTop: 16, height: 8, width: '80%', borderRadius: 4, backgroundColor: C.line }} />
      <View style={{ marginTop: 8, height: 8, width: '60%', borderRadius: 4, backgroundColor: C.line }} />
    </View>
  );
}

// iOS 26 Safari compact bar: back, address field, •••.
function SafariBar({ pressed }: { pressed?: Animated.AnimatedInterpolation<string> }) {
  const glass = 'rgba(58,58,62,0.92)';
  return (
    <View style={{ position: 'absolute', left: 8, right: 8, bottom: 18, height: 42, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: glass, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="back" size={18} color="#fff" />
      </View>
      <View style={{ flex: 1, height: 40, borderRadius: 20, backgroundColor: glass, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
        <Icon name="lock" size={10} color="#c7c7cc" />
        <Text style={{ color: '#fff', fontSize: 13 }}>roomie.app</Text>
      </View>
      <Animated.View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: glass, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {pressed && <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: pressed }} />}
        <Icon name="more" size={20} color="#fff" />
      </Animated.View>
    </View>
  );
}

function PageMenu({ anim, pressed }: { anim: Animated.Value; pressed: Animated.AnimatedInterpolation<string> }) {
  const items: [IconName, string][] = [
    ['share', 'Share'],
    ['book', 'Add to Bookmarks'],
    ['star', 'Add to Favorites'],
    ['search', 'Find on Page'],
    ['aa', 'Zoom'],
  ];
  return (
    <Animated.View
      style={{
        position: 'absolute', right: 10, bottom: 68, width: 176, borderRadius: 18, backgroundColor: 'rgba(44,44,46,0.97)', overflow: 'hidden',
        opacity: anim, transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }, { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
      }}
    >
      {items.map(([icon, label], i) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'center', height: 36, paddingHorizontal: 14, borderTopWidth: i ? 0.5 : 0, borderTopColor: SEP }}>
          {i === 0 && <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: pressed }} />}
          <Text style={{ color: '#fff', fontSize: 13, flex: 1 }}>{label}</Text>
          <Icon name={icon} size={16} color="#fff" />
        </View>
      ))}
    </Animated.View>
  );
}

function ShareSheet({ anim, scroll, pressed }: { anim: Animated.Value; scroll: Animated.Value; pressed?: Animated.AnimatedInterpolation<string> }) {
  const apps: [string, string][] = [['#34C759', 'Messages'], ['#1E7CF7', 'Mail'], ['#FFD60A', 'Notes'], ['#E1306C', 'Instagram']];
  const rows: [IconName, string][] = [
    ['copy', 'Copy'],
    ['glasses', 'Add to Reading List'],
    ['book', 'Add Bookmark'],
    ['star', 'Add to Favorites'],
    ['note', 'Add to Quick Note'],
    ['search', 'Find on Page'],
    ['plusSquare', 'Add to Home Screen'],
    ['pencil', 'Markup'],
  ];
  return (
    <Animated.View
      style={{
        position: 'absolute', left: 0, right: 0, top: 70, bottom: 0, backgroundColor: SHEET, borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden',
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [H, 0] }) }],
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12 }}>
        <View style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
          <Text style={{ color: C.gold, fontWeight: '900' }}>R</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>ROOMIE</Text>
          <Text style={{ color: '#8e8e93', fontSize: 11 }}>roomie.app · Options ›</Text>
        </View>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: ROW, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="x" size={11} color="#aeaeb2" />
        </View>
      </View>
      <View style={{ flex: 1, overflow: 'hidden' }}>
      <Animated.View style={{ transform: [{ translateY: scroll.interpolate({ inputRange: [0, 1], outputRange: [0, -LIST_SCROLL] }) }] }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 8, borderTopWidth: 0.5, borderBottomWidth: 0.5, borderColor: SEP }}>
          {apps.map(([color, label]) => (
            <View key={label} style={{ alignItems: 'center', width: 52 }}>
              <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: color }} />
              <Text style={{ color: '#fff', fontSize: 9, marginTop: 3 }}>{label}</Text>
            </View>
          ))}
        </View>
        <View style={{ margin: 10, borderRadius: 12, backgroundColor: ROW, overflow: 'hidden' }}>
          {rows.map(([icon, label], i) => (
            <View key={label} style={{ flexDirection: 'row', alignItems: 'center', height: 36, paddingHorizontal: 12, borderTopWidth: i ? 0.5 : 0, borderTopColor: SEP }}>
              {label === 'Add to Home Screen' && pressed && (
                <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: pressed }} />
              )}
              <Text style={{ color: '#fff', fontSize: 13, flex: 1 }}>{label}</Text>
              <Icon name={icon} size={17} color="#fff" />
            </View>
          ))}
        </View>
      </Animated.View>
      </View>
    </Animated.View>
  );
}

function AddSheet({ anim }: { anim: Animated.Value }) {
  return (
    <Animated.View
      style={{
        position: 'absolute', left: 0, right: 0, top: 40, bottom: 0, backgroundColor: SHEET, borderTopLeftRadius: 22, borderTopRightRadius: 22,
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [H, 0] }) }],
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48, paddingHorizontal: 14 }}>
        <Text style={{ color: IOS_BLUE, fontSize: 13 }}>Cancel</Text>
        <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>Add to Home Screen</Text>
        <Text style={{ color: IOS_BLUE, fontSize: 13, fontWeight: '700' }}>Add</Text>
      </View>
      <View style={{ marginHorizontal: 10, marginTop: 8, borderRadius: 12, backgroundColor: ROW, padding: 10, flexDirection: 'row', alignItems: 'center' }}>
        <RoomieIcon size={46} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ color: '#fff', fontSize: 14, paddingBottom: 4, borderBottomWidth: 0.5, borderBottomColor: SEP }}>ROOMIE</Text>
          <Text style={{ color: '#8e8e93', fontSize: 11, marginTop: 4 }}>https://roomie.app/</Text>
        </View>
      </View>
      <View style={{ marginHorizontal: 10, marginTop: 14, borderRadius: 12, backgroundColor: ROW, height: 40, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontSize: 13, flex: 1 }}>Open as Web App</Text>
        <View style={{ width: 40, height: 24, borderRadius: 12, backgroundColor: '#34C759', padding: 2, alignItems: 'flex-end' }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' }} />
        </View>
      </View>
      <Text style={{ color: '#8e8e93', fontSize: 10, marginHorizontal: 18, marginTop: 6 }}>An icon will be added to your Home Screen so you can quickly access this website.</Text>
    </Animated.View>
  );
}

function RoomieIcon({ size }: { size: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.23, backgroundColor: '#1a0b33', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <Text style={{ color: C.gold, fontWeight: '900', fontSize: size * 0.55, marginTop: -size * 0.08 }}>R</Text>
      <View style={{ flexDirection: 'row', gap: size * 0.07, marginTop: -size * 0.06 }}>
        <View style={{ width: size * 0.09, height: size * 0.09, borderRadius: size, backgroundColor: C.brand }} />
        <View style={{ width: size * 0.09, height: size * 0.09, borderRadius: size, backgroundColor: C.gold }} />
      </View>
    </View>
  );
}

function HomeScreen({ pop }: { pop: Animated.Value }) {
  const colors = ['#34C759', '#1E7CF7', '#FF9500', '#FF3B30', '#5E5CE6', '#FFD60A', '#64D2FF', '#BF5AF2', '#30D158', '#FF375F', '#AC8E68'];
  return (
    <View style={{ flex: 1, backgroundColor: '#2b1a52', paddingTop: 52, paddingHorizontal: 14 }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0d3b66', opacity: 0.35 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {colors.map((c, i) => (
          <View key={i} style={{ width: 42, alignItems: 'center' }}>
            <View style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: c, opacity: 0.9 }} />
            <View style={{ width: 26, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.5)', marginTop: 4 }} />
          </View>
        ))}
        <Animated.View style={{ width: 42, alignItems: 'center', transform: [{ scale: pop }], opacity: pop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }) }}>
          <RoomieIcon size={42} />
          <Text style={{ color: '#fff', fontSize: 9, marginTop: 2 }}>ROOMIE</Text>
        </Animated.View>
      </View>
      <View style={{ position: 'absolute', left: 12, right: 12, bottom: 16, height: 62, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.18)', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }}>
        {['#34C759', '#1E7CF7', '#fff', '#FF9500'].map((c) => <View key={c} style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: c }} />)}
      </View>
    </View>
  );
}

// ---------- Android ----------

function AndroidSteps({ onDone }: { onDone: () => void }) {
  const [prompt, setPrompt] = useState<{ prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> } | null>(null);
  useEffect(() => {
    if (typeof window !== 'undefined') setPrompt((window as unknown as { __roomieInstall?: typeof prompt }).__roomieInstall ?? null);
  }, []);
  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') onDone();
  };
  return (
    <View>
      {prompt ? (
        <Button title="⬇️ Install ROOMIE" kind="primary" onPress={install} style={{ marginBottom: 14 }} />
      ) : null}
      <Text style={[T.h3, { marginBottom: 8 }]}>{prompt ? 'Or do it from Chrome:' : 'In Chrome:'}</Text>
      {[
        <>Tap <Icon name="kebab" size={14} color={C.text} /> in the top right corner</>,
        <>Tap <B>Add to Home screen</B> (some phones say <B>Install app</B>)</>,
        <>Tap <B>Install</B>, then open ROOMIE from your Home Screen</>,
      ].map((s, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.gold, marginRight: 10 }}>
            <Text style={{ color: C.onGold, fontWeight: '800', fontSize: 12 }}>{i + 1}</Text>
          </View>
          <Text style={[T.body, { flex: 1 }]}>{s}</Text>
        </View>
      ))}
      <Text style={[T.sub, { fontSize: 13, marginTop: 6 }]}>Samsung Internet: tap ☰ at the bottom, then Add page to → Home screen.</Text>
    </View>
  );
}

// ---------- Opened inside Instagram / Snapchat / TikTok ----------

function InAppSteps() {
  return (
    <View>
      <Text style={[T.h3, { marginBottom: 6 }]}>First, open this in your real browser</Text>
      <Text style={[T.body, { color: C.sub, marginBottom: 10 }]}>
        You opened ROOMIE from a story, so you're inside that app's browser. It can't add to your Home Screen.
      </Text>
      {[
        <>Tap <B>•••</B> or <Icon name="share" size={14} color={C.text} /> in the corner of this screen</>,
        <>Tap <B>Open in browser</B> (or <B>Open in Safari</B> / <B>Open in Chrome</B>)</>,
        <>This popup will show up again with the last steps</>,
      ].map((s, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.gold, marginRight: 10 }}>
            <Text style={{ color: C.onGold, fontWeight: '800', fontSize: 12 }}>{i + 1}</Text>
          </View>
          <Text style={[T.body, { flex: 1 }]}>{s}</Text>
        </View>
      ))}
      <Text style={[T.sub, { fontSize: 13, marginTop: 6 }]}>Your invite code is saved in the link, so it comes with you.</Text>
    </View>
  );
}

// ---------- SF Symbols–style icons ----------

type IconName =
  | 'share' | 'more' | 'back' | 'lock' | 'book' | 'star' | 'search' | 'aa' | 'copy' | 'glasses'
  | 'note' | 'plusSquare' | 'pencil' | 'x' | 'signal' | 'wifi' | 'kebab';

export function Icon({ name, size = 18, color = '#fff' }: { name: IconName; size?: number; color?: string }) {
  const s = { stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const body = (() => {
    switch (name) {
      case 'share':
        return (<><Path d="M12 3.5v11" {...s} /><Path d="M8.2 7.3 12 3.5l3.8 3.8" {...s} /><Path d="M8.5 10H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1.5" {...s} /></>);
      case 'more':
        return (<><Circle cx={5.5} cy={12} r={1.7} fill={color} /><Circle cx={12} cy={12} r={1.7} fill={color} /><Circle cx={18.5} cy={12} r={1.7} fill={color} /></>);
      case 'kebab':
        return (<><Circle cx={12} cy={5.5} r={1.8} fill={color} /><Circle cx={12} cy={12} r={1.8} fill={color} /><Circle cx={12} cy={18.5} r={1.8} fill={color} /></>);
      case 'back':
        return <Path d="M14.5 5 7.5 12l7 7" {...s} strokeWidth={2.2} />;
      case 'lock':
        return (<><Rect x={5.5} y={10.5} width={13} height={10} rx={2} fill={color} /><Path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" {...s} strokeWidth={2.2} /></>);
      case 'book':
        return (<><Path d="M12 6.5C10 5 7 4.6 4 5.5v13c3-.9 6-.5 8 1" {...s} /><Path d="M12 6.5c2-1.5 5-1.9 8-1v13c-3-.9-6-.5-8 1z" {...s} /></>);
      case 'star':
        return <Path d="m12 3.8 2.5 5.1 5.6.8-4 4 1 5.6-5.1-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z" {...s} />;
      case 'search':
        return (<><Circle cx={10.5} cy={10.5} r={6} {...s} /><Path d="m15 15 5 5" {...s} /></>);
      case 'aa':
        return (<><Path d="m3 18 4.5-11L12 18M4.6 14.5h5.8" {...s} /><Path d="m13 18 3.5-8 3.5 8M14.2 15.5h4.6" {...s} /></>);
      case 'copy':
        return (<><Rect x={8.5} y={8.5} width={11} height={11} rx={2.2} {...s} /><Path d="M15.5 8.5V6.7a2.2 2.2 0 0 0-2.2-2.2H6.7a2.2 2.2 0 0 0-2.2 2.2v6.6a2.2 2.2 0 0 0 2.2 2.2h1.8" {...s} /></>);
      case 'glasses':
        return (<><Circle cx={7} cy={14} r={3.3} {...s} /><Circle cx={17} cy={14} r={3.3} {...s} /><Path d="M10.3 14h3.4M3.7 13.5 5 8.5M20.3 13.5 19 8.5" {...s} /></>);
      case 'note':
        return (<><Rect x={4.5} y={4.5} width={15} height={15} rx={3} {...s} /><Path d="M8 9h8M8 12.5h8M8 16h5" {...s} /></>);
      case 'plusSquare':
        return (<><Rect x={4} y={4} width={16} height={16} rx={4} {...s} /><Path d="M12 8.3v7.4M8.3 12h7.4" {...s} /></>);
      case 'pencil':
        return (<><Path d="M15.5 5.5 18.5 8.5 9 18l-4 1 1-4z" {...s} /></>);
      case 'x':
        return <Path d="M7 7l10 10M17 7 7 17" {...s} strokeWidth={2.6} />;
      case 'signal':
        return (<><Rect x={3} y={15} width={3} height={5} rx={1} fill={color} /><Rect x={8} y={12} width={3} height={8} rx={1} fill={color} /><Rect x={13} y={8.5} width={3} height={11.5} rx={1} fill={color} /><Rect x={18} y={5} width={3} height={15} rx={1} fill={color} /></>);
      case 'wifi':
        return (<><Path d="M2.5 9.5a14 14 0 0 1 19 0M5.8 13a9 9 0 0 1 12.4 0M9 16.4a4.4 4.4 0 0 1 6 0" {...s} strokeWidth={2.2} /><Circle cx={12} cy={19.3} r={1.4} fill={color} /></>);
    }
  })();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={{ marginBottom: -2 }}>
      {body}
    </Svg>
  );
}
