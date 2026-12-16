import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

// Black background with purple and gold accents.
export const C = {
  bg: '#0A0A0D',
  card: '#17151D',
  raised: '#221F2B',
  text: '#F5F3F7',
  sub: '#A39DAF',
  line: '#2E2A38',
  brand: '#8B3DFF', // purple
  brandDark: '#6A1FE0',
  gold: '#F2C230',
  onGold: '#1A1400',
  good: '#3DD68C',
  warn: '#F2C230',
  bad: '#FF6B6B',
};

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'gold';
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const bg = kind === 'primary' ? C.brand : kind === 'gold' ? C.gold : 'transparent';
  const fg = kind === 'gold' ? C.onGold : kind === 'ghost' ? C.text : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        kind === 'ghost' && { borderWidth: 1, borderColor: C.line },
        style,
      ]}
    >
      <Text style={[s.btnText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[s.chip, on && { backgroundColor: C.brand, borderColor: C.brand }]}
      accessibilityState={{ selected: !!on }}
    >
      <Text style={{ color: on ? '#fff' : C.text, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, style, ...rest } = props;
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#A8A2AD" style={[s.input, style]} {...rest} />
    </View>
  );
}

export function Avatar({ name, color = C.brand, size = 64 }: { name: string; color?: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontSize: size * 0.42, fontWeight: '700' }}>{name.slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export const T = StyleSheet.create({
  h1: { fontSize: 28, fontWeight: '800', color: C.text },
  h2: { fontSize: 20, fontWeight: '700', color: C.text },
  h3: { fontSize: 16, fontWeight: '700', color: C.text },
  body: { fontSize: 15, color: C.text, lineHeight: 21 },
  sub: { fontSize: 13, color: C.sub, lineHeight: 18 },
});

const s = StyleSheet.create({
  btn: { paddingVertical: 14, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center' },
  btnText: { fontSize: 16, fontWeight: '700' },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.card,
    marginRight: 8,
    marginBottom: 8,
  },
  label: { fontSize: 13, fontWeight: '600', color: C.sub, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    backgroundColor: C.card,
    color: C.text,
  },
  card: {
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: C.line,
  },
});
