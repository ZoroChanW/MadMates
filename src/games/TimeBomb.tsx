import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { C } from '../theme';
import { GameProps } from '../types';
import { useSfx } from '../sound';
import { confirmLeave, useHardwareBack } from '../hooks';
import { AppButton, Card, Chips, Page, PlayersEditor, Ranking, S, Text } from '../ui';
import { cleanNames, createDeck, randomInt, toFa } from '../utils';
import { bombCategories } from '../data/prompts';

type Phase = 'setup' | 'ready' | 'tick' | 'boom' | 'end';
type Fuse = 'کوتاه' | 'متوسط' | 'بلند';
const FUSES: Fuse[] = ['کوتاه', 'متوسط', 'بلند'];
const FUSE_RANGE: Record<Fuse, [number, number]> = { 'کوتاه': [10, 25], 'متوسط': [20, 45], 'بلند': [30, 60] };
const PULSE_MS = [900, 650, 450, 280]; // gets faster as the fuse burns down

export default function TimeBomb({ players, setPlayers, onExit }: GameProps) {
  const sfx = useSfx();
  const categories = useRef(createDeck(bombCategories)).current;
  const [phase, setPhase] = useState<Phase>('setup');
  const [fuse, setFuse] = useState<Fuse>('متوسط');
  const [names, setNames] = useState<string[]>([]);
  const [booms, setBooms] = useState<number[]>([]);
  const [holder, setHolder] = useState(0);
  const [category, setCategory] = useState('');
  const [stage, setStage] = useState(0);
  const [passes, setPasses] = useState(0);

  const startedAt = useRef(0);
  const fuseMs = useRef(0);
  const pulse = useRef(new Animated.Value(0)).current;
  // The fuse interval needs the latest holder without restarting.
  const holderRef = useRef(0);
  holderRef.current = holder;
  const cleaned = useMemo(() => cleanNames(players), [players]);

  const back = () => {
    if (phase === 'setup' || phase === 'end') onExit();
    else confirmLeave(onExit);
  };
  useHardwareBack(back);

  // The fuse itself: a hidden random duration, checked on a short interval.
  useEffect(() => {
    if (phase !== 'tick') return;
    const id = setInterval(() => {
      const elapsed = Date.now() - startedAt.current;
      if (elapsed >= fuseMs.current) {
        clearInterval(id);
        sfx.buzz([0, 500, 120, 500]);
        sfx.wrong();
        setBooms(prev => prev.map((b, i) => (i === holderRef.current ? b + 1 : b)));
        setPhase('boom');
        return;
      }
      const s = Math.min(3, Math.floor((elapsed / fuseMs.current) * 4));
      setStage(prev => (prev === s ? prev : s));
    }, 150);
    return () => clearInterval(id);
  }, [phase]);

  // Pulse animation speeds up with the stage.
  useEffect(() => {
    if (phase !== 'tick') return;
    const dur = PULSE_MS[stage];
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: dur / 2, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: dur / 2, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [phase, stage]);

  const start = () => {
    if (cleaned.length < 2) return;
    setNames(cleaned); setBooms(cleaned.map(() => 0));
    newRound(cleaned.length);
    sfx.tap();
  };

  const newRound = (count = names.length) => {
    setCategory(categories.draw());
    setHolder(Math.floor(Math.random() * count));
    setStage(0); setPasses(0);
    setPhase('ready');
  };

  const light = () => {
    const [lo, hi] = FUSE_RANGE[fuse];
    fuseMs.current = randomInt(lo, hi) * 1000;
    startedAt.current = Date.now();
    setStage(0);
    sfx.tap();
    setPhase('tick');
  };

  const pass = () => {
    sfx.tap();
    setPasses(p => p + 1);
    setHolder(h => (h + 1) % names.length);
  };

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] });

  if (phase === 'setup') {
    return (
      <Page title="بمب ساعتی" onBack={back}>
        <Text style={S.title}>گوشی رو زود پاس بده!</Text>
        <Text style={S.sub}>یه دسته می‌آد (مثلاً «اسم یه میوه»). هر کی گوشی دستشه باید یه مورد بگه و سریع به نفر بعدی بده. هر کی موقع منفجر شدن بمب گوشی دستش باشه، می‌بازه!</Text>
        <PlayersEditor players={players} setPlayers={setPlayers} min={2} max={10} />
        <Text style={S.fieldTitle}>طول فیتیله (زمان مخفیه)</Text>
        <Chips options={FUSES} value={fuse} onChange={setFuse} />
        <AppButton title="شروع بازی" disabled={cleaned.length < 2} onPress={start} />
        <Text style={S.note}>تکرارِ موردهایی که قبلاً گفته شده ممنوعه!</Text>
      </Page>
    );
  }

  if (phase === 'ready') {
    return (
      <Page title="بمب ساعتی" onBack={back} center>
        <Text style={S.eyebrow}>دور بعدی</Text>
        <Card>
          <Text style={S.cardHint}>دسته‌ی این دور</Text>
          <Text style={[S.prompt, { fontSize: 28 }]}>{category}</Text>
          <View style={S.cardLine} />
          <Text style={S.cardHint}>شروع‌کننده</Text>
          <Text style={[S.prompt, { fontSize: 26 }]}>{names[holder]}</Text>
        </Card>
        <AppButton title="فیتیله رو روشن کن" onPress={light} />
        <AppButton title="دسته‌ی دیگه" secondary onPress={() => { sfx.tap(); setCategory(categories.draw()); }} />
      </Page>
    );
  }

  if (phase === 'tick') {
    return (
      <Page title="بمب ساعتی" onBack={back} center>
        <Text style={S.eyebrow}>{category}</Text>
        <View style={st.bombWrap}>
          <Animated.View style={[st.bombRing, { transform: [{ scale }], borderColor: stage >= 2 ? C.danger : C.purple }]}>
            <View style={[st.bombCore, stage >= 2 && { backgroundColor: '#3A1F1F' }]}>
              <Text style={st.bombGlyph}>✹</Text>
            </View>
          </Animated.View>
        </View>
        <Text style={S.cardHint}>گوشی دست</Text>
        <Text style={[S.prompt, { fontSize: 30 }]}>{names[holder]}</Text>
        <AppButton title="گفتم! بده نفر بعد" onPress={pass} />
        <Text style={S.muted}>پاس‌ها: {toFa(passes)}</Text>
      </Page>
    );
  }

  if (phase === 'boom') {
    return (
      <Page title="بمب ساعتی" onBack={back} center>
        <Text style={[S.eyebrow, { color: C.danger }]}>BOOM</Text>
        <Card style={{ borderColor: C.danger }}>
          <Text style={[S.symbol, { color: C.danger, fontSize: 56 }]}>✺</Text>
          <Text style={S.cardHint}>منفجر شد توی دست</Text>
          <Text style={[S.prompt, { fontSize: 30, color: C.danger }]}>{names[holder]}</Text>
          <Text style={S.cardHint}>بعد از {toFa(passes)} پاس</Text>
        </Card>
        <AppButton title="دور بعد" onPress={() => { sfx.tap(); newRound(); }} />
        <AppButton title="پایان و جدول" secondary onPress={() => { sfx.tap(); setPhase('end'); }} />
      </Page>
    );
  }

  return (
    <Page title="جدول انفجارها" onBack={onExit} center>
      <Text style={S.eyebrow}>کی بیشتر بمب خورد؟</Text>
      <Ranking items={names.map((n, i) => ({ name: n, score: booms[i] }))} unit=" انفجار" />
      <AppButton title="بازی دوباره" onPress={() => setPhase('setup')} />
      <AppButton title="برگشت به خانه" secondary onPress={onExit} />
    </Page>
  );
}

const st = StyleSheet.create({
  bombWrap: { height: 220, alignItems: 'center', justifyContent: 'center', marginVertical: 4 },
  bombRing: { width: 170, height: 170, borderRadius: 85, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  bombCore: { width: 130, height: 130, borderRadius: 65, backgroundColor: C.panel2, alignItems: 'center', justifyContent: 'center' },
  bombGlyph: { color: C.text, fontSize: 56 },
});
