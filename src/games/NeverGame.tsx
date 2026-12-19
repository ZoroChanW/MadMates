import React, { useMemo, useRef, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { C } from '../theme';
import { GameProps } from '../types';
import { useSfx } from '../sound';
import { confirmLeave, useHardwareBack } from '../hooks';
import { AppButton, Card, Chips, Page, PlayersEditor, Ranking, S, Text } from '../ui';
import { cleanNames, createDeck, toFa } from '../utils';
import { neverCards } from '../data/prompts';

type Phase = 'setup' | 'play' | 'end';
const LIVES = [3, 5, 7] as const;

export default function NeverGame({ players, setPlayers, onExit }: GameProps) {
  const sfx = useSfx();
  const deck = useRef(createDeck(neverCards)).current;
  const [phase, setPhase] = useState<Phase>('setup');
  const [maxLives, setMaxLives] = useState<number>(5);
  const [names, setNames] = useState<string[]>([]);
  const [lives, setLives] = useState<number[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [card, setCard] = useState('');
  const [cardNo, setCardNo] = useState(1);
  const [winners, setWinners] = useState<string[]>([]);

  const cleaned = useMemo(() => cleanNames(players), [players]);

  const back = () => {
    if (phase === 'setup' || phase === 'end') onExit();
    else confirmLeave(onExit);
  };
  useHardwareBack(back);

  const start = () => {
    if (cleaned.length < 2) return;
    setNames(cleaned); setLives(cleaned.map(() => maxLives));
    setSelected(new Set()); setCard(deck.draw()); setCardNo(1); setWinners([]);
    sfx.tap(); setPhase('play');
  };

  const toggle = (i: number) => {
    if (lives[i] <= 0) return;
    sfx.tap();
    setSelected(prev => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  };

  const nextCard = () => {
    const aliveBefore = lives.map((l, i) => (l > 0 ? i : -1)).filter(i => i >= 0);
    const after = lives.map((l, i) => (selected.has(i) ? Math.max(0, l - 1) : l));
    const aliveAfter = after.map((l, i) => (l > 0 ? i : -1)).filter(i => i >= 0);
    setLives(after);
    setSelected(new Set());
    selected.size > 0 ? sfx.wrong() : sfx.tap();

    if (aliveAfter.length <= 1) {
      // If everyone left lost their last life together they all share the win.
      const w = aliveAfter.length === 1 ? aliveAfter : aliveBefore;
      setWinners(w.map(i => names[i]));
      sfx.correct();
      setPhase('end');
      return;
    }
    setCard(deck.draw()); setCardNo(n => n + 1);
  };

  if (phase === 'setup') {
    return (
      <Page title="من هرگز" onBack={back}>
        <Text style={S.title}>کی بیشتر زنده می‌مونه؟</Text>
        <Text style={S.sub}>یه کارت می‌آد. هر کی اون کار رو تا حالا کرده باشه، یه جون از دست می‌ده. آخرین نفری که جون داره برنده‌ست.</Text>
        <PlayersEditor players={players} setPlayers={setPlayers} min={2} max={10} />
        <Text style={S.fieldTitle}>تعداد جون‌ها</Text>
        <Chips options={LIVES} value={maxLives as 3 | 5 | 7} onChange={setMaxLives} label={v => toFa(v)} />
        <AppButton title="شروع بازی" disabled={cleaned.length < 2} onPress={start} />
      </Page>
    );
  }

  if (phase === 'end') {
    return (
      <Page title="پایان بازی" onBack={onExit} center>
        <Text style={S.eyebrow}>LAST ONE STANDING</Text>
        <Card>
          <Text style={S.symbol}>♛</Text>
          <Text style={S.cardHint}>{winners.length > 1 ? 'برنده‌ها' : 'برنده'}</Text>
          <Text style={[S.prompt, { fontSize: 28 }]}>{winners.join('، ')}</Text>
          <Text style={S.cardHint}>بعد از {toFa(cardNo)} کارت</Text>
        </Card>
        <Ranking items={names.map((n, i) => ({ name: n, score: lives[i] }))} unit=" جون" />
        <AppButton title="بازی دوباره" onPress={() => setPhase('setup')} />
        <AppButton title="برگشت به خانه" secondary onPress={onExit} />
      </Page>
    );
  }

  return (
    <Page title="من هرگز" onBack={back}>
      <Text style={[S.eyebrow, { marginTop: 8 }]}>کارت {toFa(cardNo)}</Text>
      <Card>
        <Text style={S.cardHint}>هر کی تا حالا...</Text>
        <Text style={[S.prompt, { marginTop: 8 }]}>{card}</Text>
        <Text style={S.cardHint}>...یه جون از دست می‌ده</Text>
      </Card>

      <Text style={[S.fieldTitle, { textAlign: 'center' }]}>اسم کسایی که انجام دادن رو بزنین</Text>
      <View style={S.grid}>
        {names.map((n, i) => {
          const out = lives[i] <= 0;
          const hit = selected.has(i);
          return (
            <TouchableOpacity key={n} disabled={out} onPress={() => toggle(i)}
              style={[S.gridBtn, hit && { backgroundColor: '#3A2222', borderColor: C.danger }, out && { opacity: 0.35 }]}>
              <Text style={S.gridBtnText} numberOfLines={1}>{n}</Text>
              <Text style={{ color: C.muted, fontSize: 12, marginTop: 4, letterSpacing: 2 }}>
                {out ? 'حذف شد' : '●'.repeat(lives[i]) + '○'.repeat(maxLives - lives[i])}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <AppButton title={selected.size ? `ثبت (${toFa(selected.size)} نفر جون از دست می‌دن)` : 'هیچ‌کس نکرده؛ کارت بعدی'} onPress={nextCard} />
      <AppButton title="پایان بازی" danger onPress={() => {
        const top = Math.max(...lives);
        setWinners(names.filter((_, i) => lives[i] === top));
        setPhase('end');
      }} />
    </Page>
  );
}
