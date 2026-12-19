import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { GameProps } from '../types';
import { useSfx } from '../sound';
import { confirmLeave, useHardwareBack } from '../hooks';
import { AppButton, Card, Chips, Page, PlayersEditor, Ranking, S, Text } from '../ui';
import { cleanNames, createDeck, toFa } from '../utils';
import { mostLikely } from '../data/prompts';

type Phase = 'setup' | 'ask' | 'count' | 'vote' | 'end';
const ROUNDS = [10, 15, 20] as const;

export default function MostLikely({ players, setPlayers, onExit }: GameProps) {
  const sfx = useSfx();
  const deck = useRef(createDeck(mostLikely)).current;
  const [phase, setPhase] = useState<Phase>('setup');
  const [rounds, setRounds] = useState<number>(10);
  const [names, setNames] = useState<string[]>([]);
  const [tally, setTally] = useState<number[]>([]);
  const [round, setRound] = useState(1);
  const [question, setQuestion] = useState('');
  const [count, setCount] = useState(3);
  const [picked, setPicked] = useState<number | null>(null);

  const cleaned = useMemo(() => cleanNames(players), [players]);

  const back = () => {
    if (phase === 'setup' || phase === 'end') onExit();
    else confirmLeave(onExit);
  };
  useHardwareBack(back);

  // 3 → 2 → 1 → "point!" countdown
  useEffect(() => {
    if (phase !== 'count') return;
    const id = setTimeout(() => {
      if (count > 1) { setCount(c => c - 1); sfx.tap(); }
      else { sfx.buzz(250); setPhase('vote'); }
    }, 900);
    return () => clearTimeout(id);
  }, [phase, count]);

  const start = () => {
    if (cleaned.length < 3) return;
    setNames(cleaned); setTally(cleaned.map(() => 0)); setRound(1);
    setQuestion(deck.draw()); setPicked(null);
    sfx.tap(); setPhase('ask');
  };

  const confirm = (winner: number | null) => {
    if (winner !== null) setTally(prev => prev.map((t, i) => (i === winner ? t + 1 : t)));
    sfx.tap();
    if (round >= rounds) { setPhase('end'); return; }
    setRound(r => r + 1);
    setQuestion(deck.draw()); setPicked(null);
    setPhase('ask');
  };

  if (phase === 'setup') {
    return (
      <Page title="کی بیشتر احتمال داره؟" onBack={back}>
        <Text style={S.title}>همه با هم اشاره می‌کنیم!</Text>
        <Text style={S.sub}>یه سؤال می‌آد؛ بعد از شمارش معکوس همه هم‌زمان به کسی که بیشتر بهش می‌خوره اشاره می‌کنن. کسی که بیشترین اشاره رو گرفته، یه «برچسب» می‌گیره.</Text>
        <PlayersEditor players={players} setPlayers={setPlayers} min={3} max={10} />
        <Text style={S.fieldTitle}>تعداد سؤال‌ها</Text>
        <Chips options={ROUNDS} value={rounds as 10 | 15 | 20} onChange={setRounds} label={v => toFa(v)} />
        <AppButton title="شروع بازی" disabled={cleaned.length < 3} onPress={start} />
        <Text style={S.note}>حداقل ۳ بازیکن لازمه.</Text>
      </Page>
    );
  }

  if (phase === 'end') {
    const top = Math.max(...tally);
    const champs = names.filter((_, i) => tally[i] === top && top > 0);
    return (
      <Page title="نتایج" onBack={onExit} center>
        <Text style={S.eyebrow}>THE VERDICT</Text>
        <Card>
          <Text style={S.symbol}>☻</Text>
          <Text style={S.cardHint}>بیشترین برچسب‌ها برای</Text>
          <Text style={[S.prompt, { fontSize: 28 }]}>{champs.length ? champs.join('، ') : 'هیچ‌کس! همه‌تون بی‌گناهین'}</Text>
        </Card>
        <Ranking items={names.map((n, i) => ({ name: n, score: tally[i] }))} unit=" برچسب" />
        <AppButton title="بازی دوباره" onPress={() => setPhase('setup')} />
        <AppButton title="برگشت به خانه" secondary onPress={onExit} />
      </Page>
    );
  }

  return (
    <Page title="کی بیشتر احتمال داره؟" onBack={back} center>
      <Text style={S.eyebrow}>سؤال {toFa(round)} از {toFa(rounds)}</Text>
      <Card>
        <Text style={S.cardHint}>کی بیشتر احتمال داره...</Text>
        <Text style={[S.prompt, { marginTop: 8 }]}>{question}</Text>
      </Card>

      {phase === 'ask' && (
        <>
          <AppButton title="آماده‌ایم؛ شمارش معکوس" onPress={() => { sfx.tap(); setCount(3); setPhase('count'); }} />
          <AppButton title="سؤال دیگه" secondary onPress={() => { sfx.tap(); setQuestion(deck.draw()); }} />
        </>
      )}

      {phase === 'count' && (
        <View style={{ alignItems: 'center', marginTop: 10 }}>
          <Text style={[S.bigNumber, { fontSize: 96 }]}>{toFa(count)}</Text>
          <Text style={S.muted}>آماده‌ی اشاره کردن باشین!</Text>
        </View>
      )}

      {phase === 'vote' && (
        <>
          <Text style={[S.eyebrow, { marginTop: 4 }]}>اشاره کنین! بعد بگین بیشترین اشاره مال کی بود:</Text>
          <View style={S.grid}>
            {names.map((n, i) => (
              <TouchableOpacity key={n} onPress={() => { sfx.tap(); setPicked(i); }}
                style={[S.gridBtn, picked === i && S.gridBtnActive]}>
                <Text style={S.gridBtnText} numberOfLines={1}>{n}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <AppButton title="ثبت و سؤال بعدی" disabled={picked === null} onPress={() => confirm(picked)} />
          <AppButton title="مساوی شد؛ بدون برچسب" secondary onPress={() => confirm(null)} />
        </>
      )}
    </Page>
  );
}
