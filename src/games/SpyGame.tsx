import React, { useMemo, useRef, useState } from 'react';
import { Alert, View } from 'react-native';
import { C } from '../theme';
import { GameProps } from '../types';
import { useSfx } from '../sound';
import { confirmLeave, useCountdown, useHardwareBack } from '../hooks';
import { AppButton, Card, Chips, Page, PlayersEditor, Ranking, S, Text, ToggleRow } from '../ui';
import { cleanNames, createDeck, Deck, formatTime, shuffle, toFa } from '../utils';
import { spyCategories, SpyCategoryChoice, spyPool } from '../data/words';

type Phase = 'setup' | 'deal' | 'discuss' | 'reveal';
type Role = { name: string; isSpy: boolean };
type Outcome = 'caught' | 'guessed' | 'escaped';
const MINUTES = [3, 5, 8] as const;

export default function SpyGame({ players, setPlayers, onExit }: GameProps) {
  const sfx = useSfx();
  const [phase, setPhase] = useState<Phase>('setup');
  const [category, setCategory] = useState<SpyCategoryChoice>('همه‌چی');
  const [spyCount, setSpyCount] = useState(1);
  const [spiesKnowEachOther, setSpiesKnowEachOther] = useState(false);
  const [minutes, setMinutes] = useState<number>(5);

  const [roles, setRoles] = useState<Role[]>([]);
  const [word, setWord] = useState('');
  const [starter, setStarter] = useState('');
  const [dealIndex, setDealIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  // One deck per category so a word never repeats until the pool is exhausted.
  const decks = useRef(new Map<string, Deck<string>>()).current;
  const drawWord = (cat: SpyCategoryChoice) => {
    let deck = decks.get(cat);
    if (!deck) { deck = createDeck(spyPool(cat)); decks.set(cat, deck); }
    return deck.draw();
  };

  const timer = useCountdown(minutes * 60, () => sfx.buzz([0, 400, 150, 400]));

  const names = useMemo(() => cleanNames(players), [players]);
  const maxSpies = Math.max(1, Math.floor((names.length - 1) / 2));
  const effectiveSpies = Math.min(spyCount, maxSpies);

  const back = () => {
    if (phase === 'setup') onExit();
    else confirmLeave(onExit);
  };
  useHardwareBack(back);

  const startRound = () => {
    if (names.length < 3) {
      Alert.alert('بازیکن کافی نیست', 'برای بازی جاسوس حداقل ۳ بازیکن لازم است.');
      return;
    }
    const spyIdx = new Set(shuffle(names.map((_, i) => i)).slice(0, effectiveSpies));
    setRoles(names.map((name, i) => ({ name, isSpy: spyIdx.has(i) }))); // keep seating order
    setWord(drawWord(category));
    setStarter(names[Math.floor(Math.random() * names.length)]);
    setScores(prev => Object.fromEntries(names.map(n => [n, prev[n] ?? 0])));
    setDealIndex(0); setRevealed(false); setOutcome(null);
    timer.reset(minutes * 60);
    sfx.tap(); setPhase('deal');
  };

  const nextPlayer = () => {
    sfx.tap();
    setRevealed(false);
    if (dealIndex + 1 >= roles.length) setPhase('discuss');
    else setDealIndex(i => i + 1);
  };

  const applyOutcome = (o: Outcome) => {
    if (outcome) return;
    setOutcome(o);
    setScores(prev => {
      const next = { ...prev };
      for (const r of roles) {
        if (o === 'caught' && !r.isSpy) next[r.name] = (next[r.name] ?? 0) + 1;
        if (o === 'guessed' && r.isSpy) next[r.name] = (next[r.name] ?? 0) + 1;
        if (o === 'escaped' && r.isSpy) next[r.name] = (next[r.name] ?? 0) + 2;
      }
      return next;
    });
    o === 'caught' ? sfx.correct() : sfx.wrong();
  };

  if (phase === 'setup') {
    return (
      <Page title="تنظیم بازی جاسوس" onBack={back}>
        <Text style={S.title}>چه کسانی بازی می‌کنن؟</Text>
        <Text style={S.sub}>اسم‌ها رو وارد کنین؛ گوشی بین همه می‌چرخه.</Text>
        <PlayersEditor players={players} setPlayers={setPlayers} min={3} max={10} />

        <Text style={S.fieldTitle}>دسته‌ی کلمات</Text>
        <Chips options={spyCategories} value={category} onChange={setCategory} />

        <Text style={S.fieldTitle}>تعداد جاسوس‌ها {maxSpies < 3 ? `(حداکثر ${toFa(maxSpies)} برای این تعداد بازیکن)` : ''}</Text>
        <Chips options={[1, 2, 3].filter(n => n <= maxSpies)} value={effectiveSpies} onChange={setSpyCount} label={v => toFa(v)} />
        {effectiveSpies > 1 && (
          <ToggleRow label="جاسوس‌ها هم‌دیگه رو بشناسن" value={spiesKnowEachOther} onChange={setSpiesKnowEachOther} />
        )}

        <Text style={S.fieldTitle}>زمان بحث</Text>
        <Chips options={MINUTES} value={minutes as 3 | 5 | 8} onChange={setMinutes} label={v => `${toFa(v)} دقیقه`} />

        <AppButton title="شروع پخش نقش‌ها" onPress={startRound} />
        <Text style={S.note}>موقع دیدن نقش، بقیه‌ی بازیکن‌ها نباید صفحه رو ببینن.</Text>
      </Page>
    );
  }

  if (phase === 'deal' && roles[dealIndex]) {
    const me = roles[dealIndex];
    const mates = roles.filter(r => r.isSpy && r.name !== me.name).map(r => r.name);
    return (
      <Page title="پخش مخفیانه‌ی نقش‌ها" onBack={back} center>
        <Text style={S.eyebrow}>PLAYER {dealIndex + 1} OF {roles.length}</Text>
        <View style={{ height: 4, width: '100%', backgroundColor: C.panel2, borderRadius: 3, marginBottom: 20 }}>
          <View style={{ height: 4, backgroundColor: C.purple, borderRadius: 3, width: `${((dealIndex + 1) / roles.length) * 100}%` }} />
        </View>
        <Card>
          {!revealed ? (
            <>
              <Text style={S.symbol}>✦</Text>
              <Text style={[S.prompt, { fontSize: 25 }]}>{me.name}</Text>
              <Text style={S.cardHint}>گوشی رو فقط خودت بردار و برای دیدن نقشت دکمه رو بزن.</Text>
              <AppButton title="نمایش نقش من" onPress={() => { sfx.tap(); setRevealed(true); }} />
            </>
          ) : (
            <>
              <Text style={S.symbol}>{me.isSpy ? '☠' : '✦'}</Text>
              <Text style={[S.prompt, { fontSize: 23, color: me.isSpy ? C.danger : C.green }]}>
                {me.isSpy ? 'تو جاسوسی!' : 'تو جاسوس نیستی'}
              </Text>
              <Text style={[S.cardHint, { marginTop: 18 }]}>{me.isSpy ? 'نقش تو' : 'کلمه‌ی مخفی'}</Text>
              <Text style={[S.prompt, { fontSize: 30, marginTop: 6 }]}>{me.isSpy ? 'سعی کن لو نری...' : word}</Text>
              <Text style={S.cardHint}>
                {me.isSpy
                  ? 'با سؤال پرسیدن و جواب‌های مبهم، کلمه رو حدس بزن.'
                  : 'با سؤال و جواب بفهمین جاسوس کیه؛ کلمه رو مستقیم لو نده.'}
              </Text>
              {me.isSpy && spiesKnowEachOther && mates.length > 0 && (
                <Text style={[S.cardHint, { color: C.text }]}>هم‌تیمی‌های جاسوست: {mates.join('، ')}</Text>
              )}
              <AppButton title={dealIndex + 1 === roles.length ? 'پایان پخش نقش‌ها' : 'پنهان کن و بده نفر بعد'} onPress={nextPlayer} />
            </>
          )}
        </Card>
        <Text style={S.muted}>قبل از تحویل گوشی، مطمئن شو صفحه از دید بقیه پنهانه.</Text>
      </Page>
    );
  }

  if (phase === 'discuss') {
    return (
      <Page title="وقتِ پیدا کردن جاسوسه" onBack={back} center>
        <Text style={S.eyebrow}>THE SPY IS AMONG YOU</Text>
        <Card>
          <Text style={S.cardHint}>اولین سؤال رو بپرسه:</Text>
          <Text style={[S.prompt, { fontSize: 26 }]}>{starter}</Text>
          <View style={S.cardLine} />
          <Text style={[S.bigNumber, { fontSize: 56 }]}>{formatTime(timer.left)}</Text>
          <Text style={S.cardHint}>به نوبت از هم سؤال بپرسین؛ جواب‌ها باید نشون بده کلمه رو می‌دونین ولی خود کلمه رو لو ندین.</Text>
        </Card>
        {timer.running
          ? <AppButton title="توقف زمان" secondary onPress={() => { sfx.tap(); timer.pause(); }} />
          : <AppButton title={timer.left === minutes * 60 ? 'شروع زمان بحث' : timer.left === 0 ? 'زمان تموم شد' : 'ادامه‌ی زمان'}
              disabled={timer.left === 0} secondary onPress={() => { sfx.tap(); timer.start(); }} />}
        <AppButton title="رأی دادیم؛ افشای جاسوس" onPress={() => { sfx.tap(); timer.pause(); setPhase('reveal'); }} />
      </Page>
    );
  }

  const spies = roles.filter(r => r.isSpy).map(r => r.name);
  return (
    <Page title="افشای نقش‌ها" onBack={back}>
      <Card style={{ marginTop: 10 }}>
        <Text style={S.symbol}>☠</Text>
        <Text style={S.cardHint}>{spies.length > 1 ? 'جاسوس‌ها' : 'جاسوس'}</Text>
        <Text style={[S.prompt, { fontSize: 26 }]}>{spies.join('، ')}</Text>
        <View style={S.cardLine} />
        <Text style={S.cardHint}>کلمه‌ی مخفی</Text>
        <Text style={[S.prompt, { fontSize: 28 }]}>{word}</Text>
      </Card>

      {!outcome ? (
        <>
          <Text style={S.fieldTitle}>نتیجه‌ی این دور چی شد؟</Text>
          <AppButton title="جاسوس پیدا شد (+۱ برای بقیه)" onPress={() => applyOutcome('caught')} />
          <AppButton title="پیدا شد ولی کلمه رو درست حدس زد (+۱ جاسوس)" secondary onPress={() => applyOutcome('guessed')} />
          <AppButton title="جاسوس فرار کرد (+۲ جاسوس)" danger onPress={() => applyOutcome('escaped')} />
        </>
      ) : (
        <>
          <Text style={S.fieldTitle}>جدول امتیازها</Text>
          <Ranking items={names.map(n => ({ name: n, score: scores[n] ?? 0 }))} />
          <AppButton title="دور بعدی (همین تنظیمات)" onPress={startRound} />
          <AppButton title="تغییر تنظیمات" secondary onPress={() => setPhase('setup')} />
          <AppButton title="برگشت به خانه" secondary onPress={onExit} />
        </>
      )}
    </Page>
  );
}
