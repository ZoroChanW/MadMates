import React, { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { C } from '../theme';
import { GameProps } from '../types';
import { useSfx } from '../sound';
import { confirmLeave, useHardwareBack } from '../hooks';
import { AppButton, Card, Chips, Page, PlayersEditor, Ranking, S, ScoreChips, Text } from '../ui';
import { cleanNames, createDeck, Deck, shuffle } from '../utils';
import { dares, truths } from '../data/prompts';

type Phase = 'setup' | 'pick' | 'card' | 'end';
type Kind = 'truth' | 'dare';
type Level = 'ملایم' | 'تند' | 'ترکیبی';
const LEVELS: Level[] = ['ملایم', 'تند', 'ترکیبی'];
const MAX_STREAK = 2;

const pool = (src: { soft: string[]; spicy: string[] }, level: Level) =>
  level === 'ملایم' ? src.soft : level === 'تند' ? src.spicy : [...src.soft, ...src.spicy];

export default function TruthDare({ players, setPlayers, onExit }: GameProps) {
  const sfx = useSfx();
  const [phase, setPhase] = useState<Phase>('setup');
  const [level, setLevel] = useState<Level>('ملایم');
  const [names, setNames] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  const [current, setCurrent] = useState(0);
  const [kind, setKind] = useState<Kind>('truth');
  const [card, setCard] = useState('');
  const [streaks, setStreaks] = useState<{ kind: Kind | null; count: number }[]>([]);

  const turnOrder = useRef<Deck<number> | null>(null);
  const truthDeck = useRef<Deck<string> | null>(null);
  const dareDeck = useRef<Deck<string> | null>(null);

  const cleaned = useMemo(() => cleanNames(players), [players]);

  const back = () => {
    if (phase === 'setup' || phase === 'end') onExit();
    else confirmLeave(onExit);
  };
  useHardwareBack(back);

  // Everyone gets a turn before anyone goes twice.
  const pickPlayer = (count: number) => {
    if (!turnOrder.current) return 0;
    let idx = turnOrder.current.draw();
    if (idx >= count) idx = 0;
    return idx;
  };

  const start = () => {
    if (cleaned.length < 2) return;
    setNames(cleaned);
    setScores(cleaned.map(() => 0));
    setStreaks(cleaned.map(() => ({ kind: null, count: 0 })));
    turnOrder.current = createDeck(shuffle(cleaned.map((_, i) => i)));
    truthDeck.current = createDeck(pool(truths, level));
    dareDeck.current = createDeck(pool(dares, level));
    setCurrent(pickPlayer(cleaned.length));
    sfx.tap(); setPhase('pick');
  };

  const choose = (k: Kind) => {
    const s = streaks[current];
    if (s.kind === k && s.count >= MAX_STREAK) return;
    setStreaks(prev => prev.map((x, i) => (i === current ? { kind: k, count: x.kind === k ? x.count + 1 : 1 } : x)));
    setKind(k);
    setCard((k === 'truth' ? truthDeck : dareDeck).current!.draw());
    sfx.tap(); setPhase('card');
  };

  const finish = (done: boolean) => {
    setScores(prev => prev.map((s, i) => (i === current ? Math.max(0, s + (done ? 1 : -1)) : s)));
    done ? sfx.correct() : sfx.wrong();
    setCurrent(pickPlayer(names.length));
    setPhase('pick');
  };

  if (phase === 'setup') {
    return (
      <Page title="حقیقت یا جرئت" onBack={back}>
        <Text style={S.title}>چه کسانی بازی می‌کنن؟</Text>
        <Text style={S.sub}>هر دور یه نفر به‌صورت تصادفی انتخاب می‌شه؛ تا همه یه بار نوبت نگیرن، کسی دوباره نمی‌افته.</Text>
        <PlayersEditor players={players} setPlayers={setPlayers} min={2} max={10} />
        <Text style={S.fieldTitle}>شدت سؤال‌ها</Text>
        <Chips options={LEVELS} value={level} onChange={setLevel} />
        <Text style={S.note}>انجام دادنِ چالش +۱ امتیاز می‌ده و پاس دادن −۱. یه نفر نمی‌تونه بیشتر از ۲ بار پشت هم یه نوع رو انتخاب کنه.</Text>
        <AppButton title="شروع بازی" disabled={cleaned.length < 2} onPress={start} />
      </Page>
    );
  }

  if (phase === 'pick') {
    const s = streaks[current];
    const lockT = s.kind === 'truth' && s.count >= MAX_STREAK;
    const lockD = s.kind === 'dare' && s.count >= MAX_STREAK;
    return (
      <Page title="حقیقت یا جرئت" onBack={back} center>
        <ScoreChips names={names} scores={scores} highlight={current} />
        <Text style={S.eyebrow}>نوبت</Text>
        <Card>
          <Text style={S.symbol}>◈</Text>
          <Text style={[S.prompt, { fontSize: 30 }]}>{names[current]}</Text>
          <Text style={S.cardHint}>حقیقت یا جرئت؟</Text>
        </Card>
        <AppButton title={lockT ? 'حقیقت (پشت هم زیاد شد)' : 'حقیقت'} disabled={lockT} onPress={() => choose('truth')} />
        <AppButton title={lockD ? 'جرئت (پشت هم زیاد شد)' : 'جرئت'} disabled={lockD} secondary onPress={() => choose('dare')} />
        <AppButton title="پایان بازی و نتایج" danger onPress={() => { sfx.tap(); setPhase('end'); }} />
      </Page>
    );
  }

  if (phase === 'card') {
    return (
      <Page title={kind === 'truth' ? 'حقیقت' : 'جرئت'} onBack={back} center>
        <Text style={S.eyebrow}>{kind === 'truth' ? 'TRUTH' : 'DARE'} · {names[current]}</Text>
        <Card>
          <Text style={S.symbol}>{kind === 'truth' ? '?' : '!'}</Text>
          <Text style={S.prompt}>{card}</Text>
        </Card>
        <AppButton title="✓ انجام شد (+۱)" onPress={() => finish(true)} />
        <AppButton title="✕ پاس (−۱)" danger onPress={() => finish(false)} />
        <Text style={S.muted}>هر چالشی که احساس ناراحتی می‌کنی، می‌تونی پاس بدی. بازی برای خنده‌ست.</Text>
      </Page>
    );
  }

  return (
    <Page title="نتایج" onBack={onExit} center>
      <View style={{ width: '100%' }}>
        <Text style={S.eyebrow}>FINAL SCORES</Text>
        <Ranking items={names.map((n, i) => ({ name: n, score: scores[i] }))} unit=" امتیاز" />
      </View>
      <AppButton title="بازی دوباره" onPress={() => setPhase('setup')} />
      <AppButton title="برگشت به خانه" secondary onPress={onExit} />
    </Page>
  );
}
