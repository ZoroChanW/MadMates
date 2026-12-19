import React from 'react';
import {
  View, Text as NativeText, TouchableOpacity, StyleSheet, TextInput, Switch, ScrollView,
  KeyboardAvoidingView, Platform, StyleProp, ViewStyle,
} from 'react-native';
import { C } from './theme';
import { toFa } from './utils';

export function Text(props: React.ComponentProps<typeof NativeText>) {
  const flat = StyleSheet.flatten(props.style) || {};
  const isBold = ['600', '700', '800', '900', 'bold'].includes(String(flat.fontWeight));
  return <NativeText {...props} style={[{ fontFamily: isBold ? 'Vazirmatn_700Bold' : 'Vazirmatn_400Regular' }, props.style]} />;
}

export function AppButton({ title, onPress, secondary = false, danger = false, disabled = false, style }: {
  title: string; onPress: () => void; secondary?: boolean; danger?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  return (
    <TouchableOpacity activeOpacity={0.82} disabled={disabled} onPress={onPress}
      style={[S.button, secondary && S.buttonSecondary, danger && S.buttonDanger, disabled && { opacity: 0.4 }, style]}>
      <Text style={[S.buttonText, (secondary || danger) && { color: C.text }]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function Header({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <View style={S.header}>
      {onBack
        ? <TouchableOpacity onPress={onBack} style={S.back}><Text style={S.backText}>‹</Text></TouchableOpacity>
        : <View style={{ width: 38 }} />}
      <Text style={S.headerTitle}>{title}</Text>
      <View style={{ width: 38 }} />
    </View>
  );
}

/** Standard game page: header + scrollable, centered, max-width content. */
export function Page({ title, onBack, children, center = false }: {
  title: string; onBack?: () => void; children: React.ReactNode; center?: boolean;
}) {
  return (
    <KeyboardAvoidingView style={S.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={S.inner}>
        <Header title={title} onBack={onBack} />
        <ScrollView
          contentContainerStyle={[S.pageContent, center && S.pageCenter]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[S.card, style]}>{children}</View>;
}

export function Chips<T extends string | number>({ options, value, onChange, label }: {
  options: readonly T[]; value: T; onChange: (v: T) => void; label?: (v: T) => string;
}) {
  return (
    <View style={S.chips}>
      {options.map(o => (
        <TouchableOpacity key={String(o)} onPress={() => onChange(o)} style={[S.chip, value === o && S.chipActive]}>
          <Text style={[S.chipText, value === o && S.chipTextActive]}>{label ? label(o) : String(o)}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function Stepper({ value, min, max, onChange }: {
  value: number; min: number; max: number; onChange: (v: number) => void;
}) {
  return (
    <View style={S.stepper}>
      <TouchableOpacity style={S.counterButton} onPress={() => onChange(Math.max(min, value - 1))}><Text style={S.counterText}>−</Text></TouchableOpacity>
      <Text style={S.counterValue}>{toFa(value)}</Text>
      <TouchableOpacity style={S.counterButton} onPress={() => onChange(Math.min(max, value + 1))}><Text style={S.counterText}>＋</Text></TouchableOpacity>
    </View>
  );
}

export function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={S.toggleRow}>
      <Text style={S.toggleLabel}>{label}</Text>
      <Switch value={value} onValueChange={onChange}
        trackColor={{ false: C.panel2, true: '#8A8A8A' }} thumbColor={value ? C.text : C.muted} />
    </View>
  );
}

export function PlayersEditor({ players, setPlayers, min = 2, max = 10 }: {
  players: string[]; setPlayers: React.Dispatch<React.SetStateAction<string[]>>; min?: number; max?: number;
}) {
  return (
    <View>
      {players.map((name, i) => (
        <View style={S.playerRow} key={i}>
          <Text style={S.playerNumber}>{toFa(String(i + 1).padStart(2, '0'))}</Text>
          <TextInput
            value={name}
            onChangeText={v => setPlayers(prev => prev.map((p, idx) => (idx === i ? v : p)))}
            placeholder={`اسم بازیکن ${toFa(i + 1)}`}
            placeholderTextColor={C.muted}
            style={S.playerInput}
            textAlign="right"
            maxLength={18}
          />
          {players.length > min && (
            <TouchableOpacity onPress={() => setPlayers(prev => prev.filter((_, idx) => idx !== i))}>
              <Text style={S.remove}>×</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
      {players.length < max && (
        <View style={S.inlineActions}>
          <TouchableOpacity style={S.smallAction}
            onPress={() => setPlayers(prev => (prev.length >= max ? prev : [...prev, `بازیکن ${toFa(prev.length + 1)}`]))}>
            <Text style={S.smallActionText}>＋ افزودن بازیکن</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

/** Compact scoreboard: a wrapping row of name + score pills. */
export function ScoreChips({ names, scores, highlight }: { names: string[]; scores: number[]; highlight?: number }) {
  return (
    <View style={S.scoreChips}>
      {names.map((n, i) => (
        <View key={n} style={[S.scorePill, highlight === i && S.scorePillActive]}>
          <Text style={S.scorePillName} numberOfLines={1}>{n}</Text>
          <Text style={S.scorePillValue}>{toFa(scores[i] ?? 0)}</Text>
        </View>
      ))}
    </View>
  );
}

export function Ranking({ items, unit = '' }: { items: { name: string; score: number }[]; unit?: string }) {
  const sorted = [...items].sort((a, b) => b.score - a.score);
  const top = sorted[0]?.score ?? 0;
  return (
    <View style={{ width: '100%', marginBottom: 6 }}>
      {sorted.map((it, i) => (
        <View key={it.name} style={[S.rankRow, it.score === top && top > 0 && S.rankTop]}>
          <Text style={S.rankPos}>{toFa(i + 1)}</Text>
          <Text style={S.rankName} numberOfLines={1}>{it.name}</Text>
          <Text style={S.rankScore}>{toFa(it.score)}{unit}</Text>
        </View>
      ))}
    </View>
  );
}

export const S = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 18 },
  inner: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' },
  pageContent: { paddingBottom: 28 },
  pageCenter: { flexGrow: 1, justifyContent: 'center' },

  header: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center' },
  backText: { color: C.text, fontSize: 30, lineHeight: 32 },
  headerTitle: { color: C.text, fontSize: 16, fontWeight: '800' },

  button: { backgroundColor: C.purple2, borderRadius: 15, minHeight: 58, width: '100%', alignItems: 'center', justifyContent: 'center', marginTop: 10, borderWidth: 1, borderColor: '#FFFFFF' },
  buttonSecondary: { backgroundColor: C.panel, borderColor: C.border },
  buttonDanger: { backgroundColor: '#303030', borderColor: C.red },
  buttonText: { color: C.bg, fontWeight: '800', fontSize: 16 },

  eyebrow: { color: C.purple, fontSize: 10, fontWeight: '800', letterSpacing: 2, textAlign: 'center', marginBottom: 12 },
  title: { color: C.text, fontSize: 26, fontWeight: '900', textAlign: 'right', marginTop: 14 },
  sub: { color: C.muted, fontSize: 12, textAlign: 'right', marginTop: 7, marginBottom: 18, lineHeight: 20 },
  fieldTitle: { color: C.text, fontSize: 14, fontWeight: '800', textAlign: 'right', marginTop: 16, marginBottom: 10 },
  note: { color: C.muted, textAlign: 'center', fontSize: 11, lineHeight: 18, marginTop: 13 },
  muted: { color: C.muted, fontSize: 11, textAlign: 'center', lineHeight: 19, marginTop: 14, paddingHorizontal: 8 },

  card: { width: '100%', backgroundColor: C.panel, borderRadius: 26, borderWidth: 1, borderColor: C.border, paddingHorizontal: 24, paddingVertical: 24, alignItems: 'center', marginBottom: 14 },
  cardHint: { color: C.muted, fontSize: 14, marginTop: 14, textAlign: 'center', lineHeight: 22 },
  cardLine: { width: 42, height: 2, backgroundColor: C.red, marginVertical: 20 },
  prompt: { color: C.text, fontSize: 23, lineHeight: 36, fontWeight: '800', textAlign: 'center' },
  bigNumber: { color: C.purple, fontSize: 84, fontWeight: '900', textAlign: 'center', marginVertical: 8 },
  symbol: { color: C.purple, fontSize: 38, marginBottom: 14 },

  chips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7 },
  chip: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 20, backgroundColor: C.panel, borderWidth: 1, borderColor: C.border },
  chipActive: { backgroundColor: '#3A3A3A', borderColor: C.purple },
  chipText: { color: C.muted, fontSize: 12 },
  chipTextActive: { color: '#FFFFFF', fontWeight: '800' },

  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, marginBottom: 8 },
  counterButton: { width: 42, height: 42, borderRadius: 12, backgroundColor: C.panel2, alignItems: 'center', justifyContent: 'center' },
  counterText: { color: C.text, fontSize: 22 },
  counterValue: { color: C.text, fontSize: 22, fontWeight: '900', minWidth: 30, textAlign: 'center' },

  toggleRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.panel, borderRadius: 13, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, paddingVertical: 8, marginTop: 14 },
  toggleLabel: { color: C.text, fontSize: 13, flex: 1, textAlign: 'right', marginLeft: 10 },

  playerRow: { flexDirection: 'row-reverse', alignItems: 'center', backgroundColor: C.panel, borderRadius: 13, borderWidth: 1, borderColor: C.border, marginBottom: 8, paddingHorizontal: 12, minHeight: 48 },
  playerNumber: { color: C.purple, fontSize: 11, fontWeight: '800', width: 30, textAlign: 'center' },
  playerInput: { fontFamily: 'Vazirmatn_400Regular', flex: 1, color: C.text, fontSize: 14, paddingVertical: 10 },
  remove: { color: C.red, fontSize: 24, paddingHorizontal: 6 },
  inlineActions: { flexDirection: 'row-reverse', marginTop: 2, marginBottom: 6 },
  smallAction: { paddingVertical: 9, paddingHorizontal: 12, borderRadius: 10, backgroundColor: C.panel2 },
  smallActionText: { color: C.purple, fontSize: 12, fontWeight: '700' },

  scoreChips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 16 },
  scorePill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, backgroundColor: C.panel, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingVertical: 7, paddingHorizontal: 12, maxWidth: '48%' },
  scorePillActive: { borderColor: C.purple, backgroundColor: '#292929' },
  scorePillName: { color: C.muted, fontSize: 12, flexShrink: 1 },
  scorePillValue: { color: C.text, fontSize: 15, fontWeight: '900' },

  rankRow: { flexDirection: 'row-reverse', alignItems: 'center', backgroundColor: C.panel, borderRadius: 14, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, minHeight: 50, marginBottom: 8 },
  rankTop: { borderColor: C.purple, backgroundColor: '#292929' },
  rankPos: { color: C.muted, fontSize: 13, fontWeight: '800', width: 26, textAlign: 'center' },
  rankName: { color: C.text, fontSize: 15, fontWeight: '800', flex: 1, textAlign: 'right', marginHorizontal: 8 },
  rankScore: { color: C.purple, fontSize: 16, fontWeight: '900' },

  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10, justifyContent: 'center', width: '100%' },
  gridBtn: { minWidth: '30%', flexGrow: 1, paddingVertical: 14, paddingHorizontal: 10, borderRadius: 14, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.border, alignItems: 'center' },
  gridBtnActive: { backgroundColor: '#3A3A3A', borderColor: C.purple },
  gridBtnText: { color: C.text, fontSize: 14, fontWeight: '800' },
});
