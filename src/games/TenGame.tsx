import React, { useRef, useState } from 'react';
import { View, TouchableOpacity, TextInput, StyleSheet, useWindowDimensions } from 'react-native';
import { C } from '../theme';
import { GameProps } from '../types';
import { useSfx } from '../sound';
import { confirmLeave, useHardwareBack } from '../hooks';
import { AppButton, Card, Chips, Page, S, Text } from '../ui';
import { cleanNames, createDeck, randomInt, toFa } from '../utils';
import { tenTopics } from '../data/prompts';

type Phase = 'setup' | 'clue' | 'guess' | 'result' | 'end';
const TARGETS = [5, 7, 10] as const;

const nextSecret = (prev: number) => {
  let n = randomInt(1, 9);
  while (n === prev) n = randomInt(1, 9);
  return n;
};

export default function TenGame({ players, onExit }: GameProps) {
  const { width } = useWindowDimensions();
  const sfx = useSfx();
  const seed = cleanNames(players);
  const topics = useRef(createDeck(tenTopics)).current;

  const [phase, setPhase] = useState<Phase>('setup');
  const [teamNames, setTeamNames] = useState(['تیم اول', 'تیم دوم']);
  const [teamPlayers, setTeamPlayers] = useState<string[][]>([
    [seed[0] ?? 'بازیکن ۱', seed[1] ?? 'بازیکن ۲'],
    [seed[2] ?? 'بازیکن ۳', seed[3] ?? 'بازیکن ۴'],
  ]);
  const [target, setTarget] = useState<number>(7);

  const [scores, setScores] = useState([0, 0]);
  const [active, setActive] = useState(0);
  const [speaker, setSpeaker] = useState([0, 0]); // index of the clue-giver in each team
  const [secret, setSecret] = useState(1);
  const [guess, setGuess] = useState<number | null>(null);
  const [turn, setTurn] = useState(0); // completed turns
  const [showNumber, setShowNumber] = useState(false);
  const [topic, setTopic] = useState('');

  const back = () => {
    if (phase === 'setup' || phase === 'end') onExit();
    else confirmLeave(onExit);
  };
  useHardwareBack(back);

  const giver = teamPlayers[active][speaker[active]];
  const guesser = teamPlayers[active][1 - speaker[active]];
  const correct = guess === secret;
  const endsAfterThis = turn % 2 === 0 && turn > 0 && Math.max(...scores) >= target && scores[0] !== scores[1];

  const start = () => {
    setTeamNames(prev => prev.map((n, i) => n.trim() || (i === 0 ? 'تیم اول' : 'تیم دوم')));
    setTeamPlayers(prev => prev.map((row, t) => row.map((p, j) => p.trim() || `بازیکن ${toFa(t * 2 + j + 1)}`)));
    setScores([0, 0]); setActive(0); setSpeaker([0, 0]); setTurn(0);
    setSecret(nextSecret(0)); setGuess(null); setShowNumber(false); setTopic(topics.draw());
    sfx.tap(); setPhase('clue');
  };

  const submitGuess = (n: number) => {
    const ok = n === secret;
    setGuess(n);
    if (ok) setScores(prev => prev.map((s, i) => (i === active ? s + 1 : s)));
    setTurn(t => t + 1);
    ok ? sfx.correct() : sfx.wrong();
    setPhase('result');
  };

  const next = () => {
    sfx.tap();
    if (endsAfterThis) { setPhase('end'); return; }
    setSpeaker(prev => prev.map((x, i) => (i === active ? 1 - x : x)));
    setActive(a => 1 - a);
    setSecret(s => nextSecret(s));
    setTopic(topics.draw());
    setGuess(null); setShowNumber(false);
    setPhase('clue');
  };

  const ScoreRow = () => (
    <View style={st.scoreRow}>
      {[0, 1].map(i => (
        <View key={i} style={[st.scoreCard, active === i && phase !== 'end' && st.scoreCardActive]}>
          <Text style={st.scoreTeam} numberOfLines={1}>{teamNames[i]}</Text>
          <Text style={st.scoreValue}>{toFa(scores[i])}</Text>
        </View>
      ))}
    </View>
  );

  if (phase === 'setup') {
    return (
      <Page title="تنظیم ۱۰ از ۱۰" onBack={back}>
        <Text style={S.title}>دو تیم، چهار بازیکن</Text>
        <Text style={S.sub}>اسم تیم‌ها و بازیکن‌ها رو وارد کنین. هر تیم دو نفره‌ست.</Text>
        {[0, 1].map(team => (
          <View key={team} style={[st.teamCard, { borderColor: team === 0 ? C.purple2 : '#666666' }]}>
            <TextInput value={teamNames[team]} style={st.teamName} textAlign="right" maxLength={16}
              placeholder={team === 0 ? 'نام تیم اول' : 'نام تیم دوم'} placeholderTextColor={C.muted}
              onChangeText={v => setTeamNames(prev => prev.map((x, i) => (i === team ? v : x)))} />
            {[0, 1].map(p => (
              <TextInput key={p} value={teamPlayers[team][p]} style={st.playerBox} textAlign="right" maxLength={18}
                placeholder={`بازیکن ${toFa(team * 2 + p + 1)}`} placeholderTextColor={C.muted}
                onChangeText={v => setTeamPlayers(prev => prev.map((row, i) => (i === team ? row.map((x, j) => (j === p ? v : x)) : row)))} />
            ))}
          </View>
        ))}
        <Text style={S.fieldTitle}>امتیاز پیروزی</Text>
        <Chips options={TARGETS} value={target as 5 | 7 | 10} onChange={setTarget} label={v => `${toFa(v)} امتیاز`} />
        <Text style={S.note}>در هر نوبت یه نفر عدد مخفی رو می‌بینه و با «۱۰ از ۱۰، ولی...» می‌رسونه؛ هم‌تیمی‌ش حدس می‌زنه. نقش‌ها هر نوبت جابه‌جا می‌شن. بازی وقتی تموم می‌شه که بعد از نوبت هر دو تیم، یکی از امتیاز پیروزی رد شده باشه و مساوی نباشن.</Text>
        <AppButton title="شروع بازی" onPress={start} />
      </Page>
    );
  }

  if (phase === 'clue') {
    return (
      <Page title="۱۰ از ۱۰، ولی..." onBack={back} center>
        <ScoreRow />
        <Text style={S.eyebrow}>دور {toFa(Math.floor(turn / 2) + 1)} · نوبت {teamNames[active]}</Text>
        <Card>
          <Text style={S.cardHint}>سرنخ‌دهنده</Text>
          <Text style={S.prompt}>{giver}</Text>
          <View style={S.cardLine} />
          <Text style={S.cardHint}>عدد مخفی این نوبت</Text>
          <Text style={S.bigNumber}>{showNumber ? toFa(secret) : '●'}</Text>
          <Text style={S.cardHint}>۱ یعنی افتضاح و ۹ یعنی تقریباً بی‌نقص. با یه جمله‌ی «۱۰ از ۱۰، ولی...» همین حس رو برسون؛ عدد رو مستقیم نگو.</Text>
        </Card>
        <View style={st.topicBox}>
          <View style={{ flex: 1 }}>
            <Text style={st.topicLabel}>موضوع پیشنهادی (اختیاری)</Text>
            <Text style={st.topicText}>{topic}</Text>
          </View>
          <TouchableOpacity onPress={() => { sfx.tap(); setTopic(topics.draw()); }} style={st.topicBtn}>
            <Text style={S.smallActionText}>عوض کن</Text>
          </TouchableOpacity>
        </View>
        {!showNumber
          ? <AppButton title="نمایش عدد (فقط سرنخ‌دهنده)" onPress={() => { sfx.tap(); setShowNumber(true); }} />
          : <AppButton title="عدد رو پنهان کن؛ شروع حدس" onPress={() => { sfx.tap(); setShowNumber(false); setGuess(null); setPhase('guess'); }} />}
        <Text style={S.muted}>گوشی رو فقط سرنخ‌دهنده ببینه.</Text>
      </Page>
    );
  }

  if (phase === 'guess') {
    const size = Math.min(88, (width - 80) / 3);
    return (
      <Page title="حدس هم‌تیمی" onBack={back} center>
        <Text style={S.eyebrow}>GUESS THE NUMBER</Text>
        <Text style={[S.prompt, { textAlign: 'center' }]}>{guesser}، فکر می‌کنی چه عددی رو رسوندن؟</Text>
        <Text style={[S.cardHint, { textAlign: 'center' }]}>{teamNames[active]}</Text>
        <View style={st.numberGrid}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
            <TouchableOpacity key={n} onPress={() => submitGuess(n)} style={[st.numberBtn, { width: size, height: size * 0.9 }]}>
              <Text style={st.numberText}>{toFa(n)}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Page>
    );
  }

  if (phase === 'result') {
    return (
      <Page title="نتیجه‌ی نوبت" onBack={back} center>
        <ScoreRow />
        <Card>
          <Text style={S.cardHint}>عدد اصلی</Text>
          <Text style={S.bigNumber}>{toFa(secret)}</Text>
          <View style={S.cardLine} />
          <Text style={S.cardHint}>حدس {guesser}</Text>
          <Text style={[S.bigNumber, { color: correct ? C.ok : C.danger }]}>{guess !== null ? toFa(guess) : '—'}</Text>
          <Text style={[S.prompt, { fontSize: 19, marginTop: 6 }]}>
            {correct ? `دقیقاً! یه امتیاز برای ${teamNames[active]}` : 'این بار نشد؛ امتیازی ثبت نشد'}
          </Text>
        </Card>
        <AppButton title={endsAfterThis ? 'دیدن نتیجه‌ی نهایی' : 'نوبت بعدی'} onPress={next} />
      </Page>
    );
  }

  const winner = scores[0] > scores[1] ? 0 : 1;
  return (
    <Page title="پایان بازی" onBack={onExit} center>
      <Text style={S.eyebrow}>WE HAVE A WINNER</Text>
      <Card>
        <Text style={S.symbol}>♛</Text>
        <Text style={S.cardHint}>برنده</Text>
        <Text style={[S.prompt, { fontSize: 28 }]}>{teamNames[winner]}</Text>
        <View style={S.cardLine} />
        <Text style={S.prompt}>{toFa(scores[0])} - {toFa(scores[1])}</Text>
        <Text style={S.cardHint}>{teamNames[0]} · {teamNames[1]}</Text>
      </Card>
      <AppButton title="بازی دوباره" onPress={() => setPhase('setup')} />
      <AppButton title="برگشت به خانه" secondary onPress={onExit} />
    </Page>
  );
}

const st = StyleSheet.create({
  teamCard: { backgroundColor: C.panel, borderWidth: 1, borderRadius: 18, padding: 14, marginBottom: 12, gap: 8 },
  teamName: { fontFamily: 'Vazirmatn_700Bold', color: C.text, fontSize: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border },
  playerBox: { fontFamily: 'Vazirmatn_400Regular', backgroundColor: C.panel2, color: C.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  scoreRow: { flexDirection: 'row', gap: 10, marginBottom: 22 },
  scoreCard: { flex: 1, borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: C.panel, padding: 14, alignItems: 'center' },
  scoreCardActive: { borderColor: C.purple, backgroundColor: '#292929' },
  scoreTeam: { color: C.muted, fontSize: 12, fontWeight: '800' },
  scoreValue: { color: C.text, fontSize: 34, fontWeight: '900', marginTop: 4 },
  topicBox: { width: '100%', flexDirection: 'row-reverse', alignItems: 'center', gap: 12, backgroundColor: C.panel, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 14, marginBottom: 4 },
  topicLabel: { color: C.muted, fontSize: 11, textAlign: 'right' },
  topicText: { color: C.text, fontSize: 16, fontWeight: '800', textAlign: 'right', marginTop: 3 },
  topicBtn: { backgroundColor: C.panel2, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 12 },
  numberGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, maxWidth: 330, marginTop: 26, alignSelf: 'center' },
  numberBtn: { borderRadius: 18, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  numberText: { color: C.text, fontSize: 34, fontWeight: '900' },
});
