import React, { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { C } from '../theme';
import { GameProps } from '../types';
import { useSfx } from '../sound';
import { confirmLeave, useCountdown, useHardwareBack } from '../hooks';
import { AppButton, Card, Chips, Page, PlayersEditor, Ranking, S, Text } from '../ui';
import { cleanNames, createDeck, Deck, formatTime, toFa } from '../utils';
import { charadesCategories, CharadesChoice, charadesPool } from '../data/words';

type Phase = 'setup' | 'ready' | 'play' | 'turnEnd' | 'end';
const SECONDS = [45, 60, 90] as const;
const ROUNDS = [1, 2, 3] as const;

export default function Charades({ players, setPlayers, onExit }: GameProps) {
  const sfx = useSfx();
  const [phase, setPhase] = useState<Phase>('setup');
  const [category, setCategory] = useState<CharadesChoice>('همه‌چی');
  const [seconds, setSeconds] = useState<number>(60);
  const [rounds, setRounds] = useState<number>(1);

  const [names, setNames] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  const [order, setOrder] = useState<number[]>([]); // player index for every turn
  const [turn, setTurn] = useState(0);
  const [word, setWord] = useState('');
  const [turnScore, setTurnScore] = useState(0);

  const deck = useRef<Deck<string> | null>(null);
  const cleaned = useMemo(() => cleanNames(players), [players]);

  const timer = useCountdown(seconds, () => finishTurn(true));

  const back = () => {
    if (phase === 'setup' || phase === 'end') onExit();
    else confirmLeave(onExit);
  };
  useHardwareBack(back);

  const player = order[turn] ?? 0;

  const start = () => {
    if (cleaned.length < 2) return;
    setNames(cleaned); setScores(cleaned.map(() => 0));
    setOrder(Array.from({ length: rounds }).flatMap(() => cleaned.map((_, i) => i)));
    setTurn(0);
    deck.current = createDeck(charadesPool(category));
    timer.reset(seconds);
    sfx.tap(); setPhase('ready');
  };

  const begin = () => {
    setWord(deck.current!.draw()); setTurnScore(0);
    timer.start(seconds);
    sfx.tap(); setPhase('play');
  };

  const answer = (ok: boolean) => {
    if (ok) {
      setScores(prev => prev.map((s, i) => (i === player ? s + 1 : s)));
      setTurnScore(t => t + 1);
      sfx.correct();
    } else {
      sfx.tap();
    }
    setWord(deck.current!.draw());
  };

  const finishTurn = (byTimer: boolean) => {
    timer.pause();
    if (byTimer) sfx.buzz([0, 400, 150, 400]);
    setPhase('turnEnd');
  };

  const nextTurn = () => {
    sfx.tap();
    if (turn + 1 >= order.length) { setPhase('end'); return; }
    setTurn(t => t + 1);
    timer.reset(seconds);
    setPhase('ready');
  };

  if (phase === 'setup') {
    return (
      <Page title="ایما و اشاره" onBack={back}>
        <Text style={S.title}>بدون حرف زدن بفهمون!</Text>
        <Text style={S.sub}>هر نفر به نوبت کلمه‌ها رو فقط با حرکت و ادا نشون می‌ده و بقیه حدس می‌زنن. هر حدس درست یه امتیاز برای بازیگره.</Text>
        <PlayersEditor players={players} setPlayers={setPlayers} min={2} max={10} />
        <Text style={S.fieldTitle}>دسته‌ی کلمات</Text>
        <Chips options={charadesCategories} value={category} onChange={setCategory} />
        <Text style={S.fieldTitle}>زمان هر نوبت</Text>
        <Chips options={SECONDS} value={seconds as 45 | 60 | 90} onChange={setSeconds} label={v => `${toFa(v)} ثانیه`} />
        <Text style={S.fieldTitle}>تعداد دور (هر نفر چند بار بازی کنه)</Text>
        <Chips options={ROUNDS} value={rounds as 1 | 2 | 3} onChange={setRounds} label={v => toFa(v)} />
        <AppButton title="شروع بازی" disabled={cleaned.length < 2} onPress={start} />
      </Page>
    );
  }

  if (phase === 'ready') {
    return (
      <Page title="ایما و اشاره" onBack={back} center>
        <Text style={S.eyebrow}>نوبت {toFa(turn + 1)} از {toFa(order.length)}</Text>
        <Card>
          <Text style={S.symbol}>☻</Text>
          <Text style={S.cardHint}>بازیگر</Text>
          <Text style={[S.prompt, { fontSize: 30 }]}>{names[player]}</Text>
          <Text style={S.cardHint}>گوشی رو فقط بازیگر ببینه و بقیه رو به خودشون بچرخونه. وقتی آماده‌ای شروع کن؛ زمان از همون لحظه می‌شمره.</Text>
        </Card>
        <AppButton title="شروع! کلمه رو نشونم بده" onPress={begin} />
      </Page>
    );
  }

  if (phase === 'play') {
    const low = timer.left <= 10;
    return (
      <Page title="ایما و اشاره" onBack={back} center>
        <Text style={[S.bigNumber, { fontSize: 56, color: low ? C.danger : C.purple }]}>{formatTime(timer.left)}</Text>
        <Card>
          <Text style={S.cardHint}>اجرا کن:</Text>
          <Text style={[S.prompt, { fontSize: 32, marginTop: 8 }]}>{word}</Text>
        </Card>
        <AppButton title="✓ حدس زدن؛ کلمه‌ی بعدی" onPress={() => answer(true)} />
        <AppButton title="⤼ پاس (کلمه‌ی دیگه)" secondary onPress={() => answer(false)} />
        <Text style={S.muted}>امتیاز این نوبت: {toFa(turnScore)}</Text>
        <AppButton title="تموم شد، نوبت بعدی" danger onPress={() => finishTurn(false)} />
      </Page>
    );
  }

  if (phase === 'turnEnd') {
    const isLast = turn + 1 >= order.length;
    return (
      <Page title="پایان نوبت" onBack={back} center>
        <Card>
          <Text style={S.cardHint}>{names[player]} در این نوبت</Text>
          <Text style={S.bigNumber}>{toFa(turnScore)}</Text>
          <Text style={S.cardHint}>کلمه درست حدس زده شد</Text>
        </Card>
        <View style={{ width: '100%' }}>
          <Ranking items={names.map((n, i) => ({ name: n, score: scores[i] }))} />
        </View>
        <AppButton title={isLast ? 'دیدن نتیجه‌ی نهایی' : 'نوبت بعدی'} onPress={nextTurn} />
      </Page>
    );
  }

  return (
    <Page title="نتایج" onBack={onExit} center>
      <Text style={S.eyebrow}>FINAL SCORES</Text>
      <Ranking items={names.map((n, i) => ({ name: n, score: scores[i] }))} unit=" امتیاز" />
      <AppButton title="بازی دوباره" onPress={() => setPhase('setup')} />
      <AppButton title="برگشت به خانه" secondary onPress={onExit} />
    </Page>
  );
}
