import React, { useMemo, useState } from 'react';
import {
  SafeAreaView, View, Text as NativeText, TouchableOpacity, StyleSheet, ScrollView,
  TextInput, StatusBar, Alert, KeyboardAvoidingView, Platform, useWindowDimensions
} from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { useFonts } from '@expo-google-fonts/vazirmatn/useFonts';
import { Vazirmatn_400Regular } from '@expo-google-fonts/vazirmatn/400Regular';
import { Vazirmatn_700Bold } from '@expo-google-fonts/vazirmatn/700Bold';

type Screen = 'home' | 'tenSetup' | 'tenClue' | 'tenGuess' | 'tenCheck' | 'spySetup' | 'spyDeal' | 'spyDiscussion';
type Category = 'همه‌چی' | 'فیلم و سریال' | 'خوراکی' | 'مکان‌ها' | 'اشیا';

const C = {
  bg: '#080808',
  panel: '#151515',
  panel2: '#202020',
  border: '#383838',
  purple: '#F2F2F2',
  purple2: '#E5E5E5',
  red: '#858585',
  text: '#FAFAFA',
  muted: '#A6A6A6',
  green: '#FFFFFF',
};

const words: Record<Exclude<Category, 'همه‌چی'>, string[]> = {
  'فیلم و سریال': ['جوکر', 'ارباب حلقه‌ها', 'شرلوک', 'بریکینگ بد', 'هری پاتر', 'تایتانیک', 'ماتریکس'],
  'خوراکی': ['پیتزا', 'قورمه‌سبزی', 'بستنی', 'فلافل', 'سوشی', 'سیب‌زمینی سرخ‌کرده', 'کیک شکلاتی'],
  'مکان‌ها': ['کتابخانه', 'فرودگاه', 'بیمارستان', 'پارک آبی', 'سینما', 'قلعه', 'رستوران'],
  'اشیا': ['هدفون', 'چتر', 'آینه', 'ساعت', 'چراغ‌قوه', 'چمدان', 'دوربین']
};

const categories: Category[] = ['همه‌چی', 'فیلم و سریال', 'خوراکی', 'مکان‌ها', 'اشیا'];

function randomItem<T,>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function Text(props: React.ComponentProps<typeof NativeText>) {
  const flat = StyleSheet.flatten(props.style) || {};
  const isBold = ['600', '700', '800', '900', 'bold'].includes(String(flat.fontWeight));
  return <NativeText {...props} style={[{ fontFamily: isBold ? 'Vazirmatn_700Bold' : 'Vazirmatn_400Regular' }, props.style]} />;
}

function AppButton({ title, onPress, secondary = false, danger = false, disabled = false }: {
  title: string; onPress: () => void; secondary?: boolean; danger?: boolean; disabled?: boolean;
}) {
  return (
    <TouchableOpacity activeOpacity={0.82} disabled={disabled} onPress={onPress}
      style={[styles.button, secondary && styles.buttonSecondary, danger && styles.buttonDanger, disabled && { opacity: 0.4 }]}>
      <Text style={[styles.buttonText, (secondary || danger) && { color: C.text }]}>{title}</Text>
    </TouchableOpacity>
  );
}

function Header({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <View style={styles.header}>
      {onBack ? <TouchableOpacity onPress={onBack} style={styles.back}><Text style={styles.backText}>‹</Text></TouchableOpacity> : <View style={{ width: 38 }} />}
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={{ width: 38 }} />
    </View>
  );
}

export default function App() {
  const { width } = useWindowDimensions();
  useFonts({ Vazirmatn_400Regular, Vazirmatn_700Bold });
  const compact = width < 370;
  const tapSound = useAudioPlayer(require('./assets/sfx/tap.wav'));
  const correctSound = useAudioPlayer(require('./assets/sfx/correct.wav'));
  const wrongSound = useAudioPlayer(require('./assets/sfx/wrong.wav'));
  const playSound = (player: typeof tapSound) => { try { player.seekTo(0); player.play(); } catch {} };
  const [screen, setScreen] = useState<Screen>('home');
  const [teamNames, setTeamNames] = useState(['تیم بنفش', 'تیم قرمز']);
  const [teamPlayers, setTeamPlayers] = useState([['بازیکن ۱', 'بازیکن ۲'], ['بازیکن ۳', 'بازیکن ۴']]);
  const [scores, setScores] = useState([0, 0]);
  const [activeTeam, setActiveTeam] = useState(0);
  const [speakerIndex, setSpeakerIndex] = useState([0, 0]);
  const [secretNumber, setSecretNumber] = useState(1);
  const [guess, setGuess] = useState<number | null>(null);
  const [turnNumber, setTurnNumber] = useState(1);
  const [players, setPlayers] = useState(['بازیکن ۱', 'بازیکن ۲', 'بازیکن ۳', 'بازیکن ۴']);
  const [category, setCategory] = useState<Category>('همه‌چی');
  const [spyCount, setSpyCount] = useState(1);
  const [roles, setRoles] = useState<{ name: string; isSpy: boolean }[]>([]);
  const [dealIndex, setDealIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [secretWord, setSecretWord] = useState('');
  const [round, setRound] = useState(1);

  const validPlayers = useMemo(() => players.map(p => p.trim()).filter(Boolean), [players]);

  const startTen = () => {
    setScores([0, 0]); setActiveTeam(0); setSpeakerIndex([0, 0]); setTurnNumber(1);
    setSecretNumber(1 + Math.floor(Math.random() * 9)); setGuess(null);
    playSound(tapSound); setScreen('tenClue');
  };
  const beginGuess = () => { playSound(tapSound); setGuess(null); setScreen('tenGuess'); };
  const submitGuess = (value: number) => { setGuess(value); playSound(tapSound); setScreen('tenCheck'); };
  const finishTenTurn = (wasCorrect: boolean) => {
    playSound(wasCorrect ? correctSound : wrongSound);
    if (wasCorrect) setScores(prev => prev.map((score, i) => i === activeTeam ? score + 1 : score));
    const nextTeam = activeTeam === 0 ? 1 : 0;
    setActiveTeam(nextTeam);
    setSpeakerIndex(prev => prev.map((idx, i) => i === activeTeam ? 1 - idx : idx));
    setSecretNumber(1 + Math.floor(Math.random() * 9)); setTurnNumber(n => n + 1);
    setGuess(null); setScreen('tenClue');
  };

  const startSpy = () => {
    if (validPlayers.length < 3) {
      Alert.alert('بازیکن کافی نیست', 'برای بازی مافیا/جاسوس حداقل ۳ بازیکن لازم است.');
      return;
    }
    if (spyCount >= validPlayers.length) {
      Alert.alert('تعداد جاسوس‌ها زیاده!', 'تعداد جاسوس‌ها باید از تعداد بازیکن‌ها کمتر باشد.');
      return;
    }
    const pool = category === 'همه‌چی'
      ? Object.values(words).flat()
      : words[category];
    const word = randomItem(pool);
    const spyIndexes = new Set<number>();
    while (spyIndexes.size < spyCount) spyIndexes.add(Math.floor(Math.random() * validPlayers.length));
    setSecretWord(word);
    setRoles(validPlayers.map((name, i) => ({ name, isSpy: spyIndexes.has(i) })));
    setDealIndex(0);
    setRevealed(false);
    setRound(r => r + 1);
    setScreen('spyDeal');
  };

  const resetToHome = () => {
    setScreen('home');
    setRevealed(false);
  };

  const nextPlayer = () => {
    setRevealed(false);
    if (dealIndex + 1 >= roles.length) setScreen('spyDiscussion');
    else setDealIndex(i => i + 1);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ExpoStatusBar style="light" />
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      {screen === 'home' && (
        <ScrollView contentContainerStyle={[styles.homeContent, { paddingHorizontal: compact ? 15 : 22, width: '100%', alignSelf: 'center' }]}><View style={{ width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          <View style={styles.brandRow}>
            <View style={styles.logo}><Text style={styles.logoText}>M</Text></View>
            <View>
              <Text style={styles.brand}>MADmates</Text>
              <Text style={styles.tagline}>جمع رفقا، شروع هرج‌ومرج</Text>
            </View>
          </View>
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>THE PARTY STARTS HERE</Text>
            <Text style={styles.heroTitle}>شبِ بازی،{'\n'}قانونِ خودت.</Text>
            <Text style={styles.heroSub}>گوشی رو بچرخون، نوبتی بازی کنین و ببینین آخرش کی لو می‌ره.</Text>
            <View style={styles.heroOrb} />
          </View>
          <Text style={styles.sectionTitle}>بازی‌ها <Text style={styles.sectionCount}>۰۲</Text></Text>
          <TouchableOpacity style={styles.gameCard} activeOpacity={0.85} onPress={() => setScreen('tenSetup')}>
            <View style={[styles.gameIcon, { backgroundColor: '#242424' }]}><Text style={styles.gameIconText}>10</Text></View>
            <View style={styles.gameInfo}>
              <Text style={styles.gameTitle}>۱۰ از ۱۰، ولی...</Text>
              <Text style={styles.gameDesc}>عدد رو با یه سناریو به هم‌تیمی‌ات برسون!</Text>
              <Text style={styles.gameMeta}>۴ بازیکن · ۲ تیم دونفره</Text>
            </View>
            <Text style={styles.chevron}>‹</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.gameCard} activeOpacity={0.85} onPress={() => setScreen('spySetup')}>
            <View style={[styles.gameIcon, { backgroundColor: '#242424' }]}><Text style={styles.spyIcon}>◉</Text></View>
            <View style={styles.gameInfo}>
              <Text style={styles.gameTitle}>جاسوس</Text>
              <Text style={styles.gameDesc}>همه یه کلمه دارن؛ جز کسی که نباید بفهمه!</Text>
              <Text style={styles.gameMeta}>۳ تا ۱۰ بازیکن  ·  آفلاین</Text>
            </View>
            <Text style={styles.chevron}>‹</Text>
          </TouchableOpacity>
          <View style={styles.footer}><Text style={styles.footerText}>نسخه‌ی آزمایشی ۰.۲ · ساخته‌شده برای دورهمی‌ها</Text></View>
          </View>
        </ScrollView>
      )}


      {screen === 'tenSetup' && (
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Header title="تنظیم بازی ۱۰ از ۱۰" onBack={resetToHome} />
          <ScrollView contentContainerStyle={[styles.setupContent, { paddingBottom: 36 }]}>
            <Text style={styles.setupTitle}>دو تیم، چهار بازیکن</Text>
            <Text style={styles.setupSub}>اسم تیم‌ها و بازیکن‌ها رو وارد کنین.</Text>
            {[0, 1].map(team => (
              <View key={team} style={[styles.teamSetupCard, { borderColor: team === 0 ? C.purple2 : '#666666' }]}>
                <TextInput value={teamNames[team]} onChangeText={v => setTeamNames(prev => prev.map((x,i) => i === team ? v : x))}
                  style={styles.teamNameInput} textAlign="right" placeholder={team === 0 ? 'نام تیم اول' : 'نام تیم دوم'} placeholderTextColor={C.muted}/>
                {[0, 1].map(player => (
                  <TextInput key={player} value={teamPlayers[team][player]}
                    onChangeText={v => setTeamPlayers(prev => prev.map((row,i) => i === team ? row.map((x,j) => j === player ? v : x) : row))}
                    style={styles.playerInputBox} textAlign="right" placeholder={`بازیکن ${team * 2 + player + 1}`} placeholderTextColor={C.muted}/>
                ))}
              </View>
            ))}
            <Text style={styles.note}>هر تیم در نوبت خودش یک نفر سرنخ می‌ده و نفر دوم حدس می‌زنه. نقش‌ها در نوبت بعدی جابه‌جا می‌شن.</Text>
            <AppButton title="شروع بازی" onPress={startTen} />
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {screen === 'tenClue' && (
        <View style={styles.screen}>
          <Header title="۱۰ از ۱۰، ولی..." onBack={resetToHome} />
          <ScrollView contentContainerStyle={styles.gamePlayContent}>
            <View style={styles.scoreRow}>
              {[0,1].map(i => <View key={i} style={[styles.scoreCard, activeTeam === i && styles.scoreCardActive]}>
                <Text style={styles.scoreTeam}>{teamNames[i] || `تیم ${i+1}`}</Text>
                <Text style={styles.scoreValue}>{scores[i]}</Text>
              </View>)}
            </View>
            <Text style={styles.eyebrow}>نوبت {teamNames[activeTeam]}</Text>
            <View style={styles.tenCard}>
              <Text style={styles.cardHint}>سرنخ‌دهنده</Text>
              <Text style={styles.prompt}>{teamPlayers[activeTeam][speakerIndex[activeTeam]] || 'بازیکن'}</Text>
              <View style={styles.cardLine}/>
              <Text style={styles.cardHint}>عدد مخفی این نوبت</Text>
              <Text style={styles.secretNumber}>{secretNumber}</Text>
              <Text style={styles.cardHint}>این عدد رو به هم‌تیمی‌ات نگو؛ با یه جمله‌ی «۱۰ از ۱۰، ولی...» برسونش.</Text>
            </View>
            <Text style={styles.mutedCenter}>گوشی رو فقط سرنخ‌دهنده ببینه. وقتی آماده شدین، عدد رو پنهان کن.</Text>
            <AppButton title="عدد رو پنهان کن؛ شروع حدس" onPress={beginGuess}/>
          </ScrollView>
        </View>
      )}

      {screen === 'tenGuess' && (
        <View style={styles.screen}>
          <Header title="حدس هم‌تیمی" onBack={() => setScreen('tenClue')} />
          <View style={styles.centerContent}>
            <Text style={styles.eyebrow}>GUESS THE NUMBER</Text>
            <Text style={styles.prompt}>هم‌تیمی‌ات چه عددی رو منتقل کرد؟</Text>
            <Text style={styles.cardHint}>تیم: {teamNames[activeTeam]}</Text>
            <View style={styles.numberGrid}>
              {[1,2,3,4,5,6,7,8,9].map(n => (
                <TouchableOpacity key={n} onPress={() => submitGuess(n)} style={[styles.numberButton, { width: Math.min(88, (width - 80) / 3), height: Math.min(76, (width - 80) / 3) }]}>
                  <Text style={styles.numberButtonText}>{n}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      )}

      {screen === 'tenCheck' && (
        <View style={styles.screen}>
          <Header title="ثبت نتیجه" onBack={resetToHome} />
          <View style={styles.centerContent}>
            <Text style={styles.eyebrow}>CHECK THE ANSWER</Text>
            <View style={styles.tenCard}>
              <Text style={styles.cardHint}>عدد اصلی</Text>
              <Text style={styles.secretNumber}>{secretNumber}</Text>
              <View style={styles.cardLine}/>
              <Text style={styles.cardHint}>حدس هم‌تیمی</Text>
              <Text style={[styles.secretNumber, { color: guess === secretNumber ? C.green : C.red }]}>{guess ?? '—'}</Text>
              <Text style={styles.cardHint}>آیا حدس درست بود؟</Text>
            </View>
            <AppButton title="✓ درست بود؛ یک امتیاز" onPress={() => finishTenTurn(true)}/>
            <AppButton title="✕ اشتباه بود؛ بدون امتیاز" danger onPress={() => finishTenTurn(false)}/>
            <Text style={styles.mutedCenter}>امتیازدهی با تأیید شما انجام می‌شه.</Text>
          </View>
        </View>
      )}

      {screen === 'spySetup' && (
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Header title="تنظیم بازی جاسوس" onBack={resetToHome} />
          <ScrollView contentContainerStyle={styles.setupContent} keyboardShouldPersistTaps="handled">
            <Text style={styles.setupTitle}>چه کسانی بازی می‌کنن؟</Text>
            <Text style={styles.setupSub}>اسم‌ها رو وارد کنین؛ گوشی بین همه می‌چرخه.</Text>
            {players.map((name, i) => (
              <View style={styles.playerRow} key={i}>
                <Text style={styles.playerNumber}>{String(i + 1).padStart(2, '0')}</Text>
                <TextInput
                  value={name}
                  onChangeText={value => setPlayers(prev => prev.map((p, idx) => idx === i ? value : p))}
                  placeholder={`اسم بازیکن ${i + 1}`}
                  placeholderTextColor={C.muted}
                  style={styles.playerInput}
                  textAlign="right"
                  maxLength={18}
                />
                {players.length > 3 && <TouchableOpacity onPress={() => setPlayers(prev => prev.filter((_, idx) => idx !== i))}><Text style={styles.remove}>×</Text></TouchableOpacity>}
              </View>
            ))}
            <View style={styles.inlineActions}>
              <TouchableOpacity style={styles.smallAction} onPress={() => {
                if (players.length >= 10) return;
                setPlayers(prev => [...prev, `بازیکن ${prev.length + 1}`]);
              }}><Text style={styles.smallActionText}>＋ افزودن بازیکن</Text></TouchableOpacity>
            </View>

            <Text style={styles.fieldTitle}>دسته‌ی کلمات</Text>
            <View style={styles.chips}>
              {categories.map(cat => (
                <TouchableOpacity key={cat} onPress={() => setCategory(cat)} style={[styles.chip, category === cat && styles.chipActive]}>
                  <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.fieldTitle}>تعداد جاسوس‌ها</Text>
            <View style={styles.spyCounter}>
              <TouchableOpacity style={styles.counterButton} onPress={() => setSpyCount(n => Math.max(1, n - 1))}><Text style={styles.counterText}>−</Text></TouchableOpacity>
              <Text style={styles.counterValue}>{spyCount}</Text>
              <TouchableOpacity style={styles.counterButton} onPress={() => setSpyCount(n => Math.min(3, n + 1))}><Text style={styles.counterText}>＋</Text></TouchableOpacity>
            </View>
            <AppButton title="شروع پخش نقش‌ها" onPress={startSpy} />
            <Text style={styles.note}>نکته: موقع دیدن نقش، بقیه‌ی بازیکن‌ها نباید صفحه رو ببینن.</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {screen === 'spyDeal' && roles[dealIndex] && (
        <View style={styles.screen}>
          <Header title="پخش مخفیانه‌ی نقش‌ها" onBack={() => setScreen('spySetup')} />
          <View style={styles.centerContent}>
            <Text style={styles.eyebrow}>PLAYER {dealIndex + 1} OF {roles.length}</Text>
            <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${((dealIndex + 1) / roles.length) * 100}%` }]} /></View>
            <View style={styles.secretCard}>
              {!revealed ? (
                <>
                  <Text style={styles.secretSymbol}>✦</Text>
                  <Text style={styles.secretTitle}>{roles[dealIndex].name}</Text>
                  <Text style={styles.secretDescription}>گوشی رو فقط خودت بردار و برای دیدن نقشت دکمه رو بزن.</Text>
                  <AppButton title="نمایش نقش من" onPress={() => setRevealed(true)} />
                </>
              ) : (
                <>
                  <Text style={styles.secretSymbol}>{roles[dealIndex].isSpy ? '☠' : '✦'}</Text>
                  <Text style={[styles.roleTitle, roles[dealIndex].isSpy && { color: C.red }]}>
                    {roles[dealIndex].isSpy ? 'تو جاسوسی!' : 'تو جاسوس نیستی'}
                  </Text>
                  <Text style={styles.wordLabel}>{roles[dealIndex].isSpy ? 'نقش تو' : 'کلمه‌ی مخفی'}</Text>
                  <Text style={styles.secretWord}>{roles[dealIndex].isSpy ? 'سعی کن لو نری...' : secretWord}</Text>
                  <Text style={styles.secretDescription}>{roles[dealIndex].isSpy ? 'با سؤال پرسیدن و جواب‌های مبهم، کلمه رو حدس بزن.' : 'با سؤال و جواب بفهمین جاسوس کیه؛ کلمه رو مستقیم لو نده.'}</Text>
                  <AppButton title={dealIndex + 1 === roles.length ? 'پایان پخش نقش‌ها' : 'پنهان کن و بده نفر بعد'} onPress={nextPlayer} />
                </>
              )}
            </View>
            <Text style={styles.mutedCenter}>قبل از تحویل گوشی، مطمئن شو صفحه از دید بقیه پنهانه.</Text>
          </View>
        </View>
      )}

      {screen === 'spyDiscussion' && (
        <View style={styles.screen}>
          <Header title="وقتِ پیدا کردن جاسوسه" onBack={resetToHome} />
          <View style={styles.centerContent}>
            <Text style={styles.eyebrow}>THE SPY IS AMONG YOU</Text>
            <View style={styles.discussionCard}>
              <Text style={styles.secretSymbol}>♟</Text>
              <Text style={styles.discussionTitle}>همه آماده‌ان؟</Text>
              <Text style={styles.discussionText}>حالا به نوبت از هم سؤال بپرسین. جواب‌ها باید نشون بده که کلمه رو می‌دونین، اما نباید خود کلمه رو لو بدین.</Text>
              <View style={styles.ruleLine} />
              <Text style={styles.ruleText}>وقتی به نتیجه رسیدین، رأی‌گیری کنین و جاسوس رو پیدا کنین.</Text>
            </View>
            <AppButton title="دور جدید" onPress={() => setScreen('spySetup')} />
            <AppButton title="برگشت به خانه" secondary onPress={resetToHome} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0 },
  homeContent: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 18, flexGrow: 1 },
  brandRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, marginBottom: 16 },
  logo: { width: 48, height: 48, borderRadius: 15, backgroundColor: C.purple2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E5E5E5' },
  logoText: { color: '#FFF', fontSize: 27, fontWeight: '900', fontStyle: 'italic' },
  brand: { color: C.text, fontSize: 23, fontWeight: '900', letterSpacing: 1 },
  tagline: { color: C.muted, fontSize: 11, marginTop: 2, textAlign: 'right' },
  hero: { backgroundColor: C.panel, borderRadius: 24, padding: 22, minHeight: 190, overflow: 'hidden', borderWidth: 1, borderColor: C.border, marginBottom: 27 },
  eyebrow: { color: C.purple, fontSize: 10, fontWeight: '800', letterSpacing: 2, textAlign: 'center', marginBottom: 12 },
  heroTitle: { color: C.text, fontSize: 39, lineHeight: 49, fontWeight: '900', textAlign: 'right' },
  heroSub: { color: C.muted, fontSize: 13, lineHeight: 22, textAlign: 'right', marginTop: 10, maxWidth: '82%' },
  heroOrb: { position: 'absolute', width: 145, height: 145, borderRadius: 100, borderWidth: 1, borderColor: '#666666', right: -62, top: 22, opacity: 0.65 },
  sectionTitle: { color: C.text, fontSize: 19, fontWeight: '800', textAlign: 'right', marginBottom: 13 },
  sectionCount: { color: C.purple, fontSize: 12 },
  gameCard: { backgroundColor: C.panel, borderWidth: 1, borderColor: C.border, borderRadius: 19, padding: 15, flexDirection: 'row-reverse', alignItems: 'center', marginBottom: 12, gap: 13 },
  gameIcon: { width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  gameIconText: { color: '#FFFFFF', fontSize: 21, fontWeight: '900' },
  spyIcon: { color: '#FFFFFF', fontSize: 27 },
  gameInfo: { flex: 1 },
  gameTitle: { color: C.text, textAlign: 'right', fontWeight: '800', fontSize: 17 },
  gameDesc: { color: C.muted, textAlign: 'right', fontSize: 13, marginTop: 5, lineHeight: 19 },
  gameMeta: { color: C.purple, textAlign: 'right', fontSize: 10, marginTop: 7 },
  chevron: { color: C.muted, fontSize: 28 },
  footer: { marginTop: 18, alignItems: 'center' },
  footerText: { color: '#716779', fontSize: 10 },
  screen: { flex: 1, paddingHorizontal: 18 },
  header: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center' },
  backText: { color: C.text, fontSize: 30, lineHeight: 32 },
  headerTitle: { color: C.text, fontSize: 16, fontWeight: '800' },
  centerContent: { flex: 1, justifyContent: 'flex-start', alignItems: 'center', paddingTop: 18, paddingBottom: 18 },
  tenCard: { width: '100%', backgroundColor: C.panel, borderRadius: 26, borderWidth: 1, borderColor: C.border, paddingHorizontal: 24, paddingVertical: 24, alignItems: 'center', marginBottom: 18 },
  tenNumber: { color: C.purple, fontSize: 17, fontWeight: '900', letterSpacing: 3 },
  cardLine: { width: 42, height: 2, backgroundColor: C.red, marginVertical: 22 },
  prompt: { color: C.text, fontSize: 23, lineHeight: 35, fontWeight: '800', textAlign: 'center' },
  teamSetupCard: { backgroundColor: C.panel, borderWidth: 1, borderRadius: 18, padding: 14, marginBottom: 12, gap: 8 },
  teamNameInput: { fontFamily: 'Vazirmatn_700Bold', color: C.text, fontSize: 16, fontWeight: '900', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border },
  playerInputBox: { fontFamily: 'Vazirmatn_400Regular', backgroundColor: C.panel2, color: C.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13 },
  gamePlayContent: { flexGrow: 1, justifyContent: 'center', paddingBottom: 28, width: '100%', maxWidth: 560, alignSelf: 'center' },
  scoreRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  scoreCard: { flex: 1, borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: C.panel, padding: 14, alignItems: 'center' },
  scoreCardActive: { borderColor: C.purple, backgroundColor: '#292929' },
  scoreTeam: { color: C.muted, fontSize: 12, fontWeight: '800' },
  scoreValue: { color: C.text, fontSize: 34, fontWeight: '900', marginTop: 4 },
  secretNumber: { color: C.purple, fontSize: 84, fontWeight: '900', textAlign: 'center', marginVertical: 8 },
  numberGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, maxWidth: 330, marginTop: 26 },
  numberButton: { width: 92, height: 82, borderRadius: 18, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  numberButtonText: { color: C.text, fontSize: 34, fontWeight: '900' },
  cardHint: { color: C.muted, fontSize: 14, marginTop: 14 },
  mutedCenter: { color: C.muted, fontSize: 11, textAlign: 'center', lineHeight: 19, marginBottom: 17, paddingHorizontal: 8 },
  button: { backgroundColor: C.purple2, borderRadius: 15, minHeight: 58, width: '100%', alignItems: 'center', justifyContent: 'center', marginTop: 10, borderWidth: 1, borderColor: '#FFFFFF' },
  buttonSecondary: { backgroundColor: C.panel, borderColor: C.border },
  buttonDanger: { backgroundColor: '#303030', borderColor: C.red },
  buttonText: { color: C.bg, fontWeight: '800', fontSize: 16 },
  setupContent: { paddingBottom: 28 },
  setupTitle: { color: C.text, fontSize: 26, fontWeight: '900', textAlign: 'right', marginTop: 14 },
  setupSub: { color: C.muted, fontSize: 12, textAlign: 'right', marginTop: 7, marginBottom: 18 },
  playerRow: { flexDirection: 'row-reverse', alignItems: 'center', backgroundColor: C.panel, borderRadius: 13, borderWidth: 1, borderColor: C.border, marginBottom: 8, paddingHorizontal: 12, minHeight: 48 },
  playerNumber: { color: C.purple, fontSize: 11, fontWeight: '800', width: 30, textAlign: 'center' },
  playerInput: { fontFamily: 'Vazirmatn_400Regular', flex: 1, color: C.text, fontSize: 13, paddingVertical: 10 },
  remove: { color: C.red, fontSize: 23, paddingHorizontal: 5 },
  inlineActions: { flexDirection: 'row-reverse', marginTop: 2, marginBottom: 15 },
  smallAction: { paddingVertical: 9, paddingHorizontal: 12, borderRadius: 10, backgroundColor: C.panel2 },
  smallActionText: { color: C.purple, fontSize: 12, fontWeight: '700' },
  fieldTitle: { color: C.text, fontSize: 14, fontWeight: '800', textAlign: 'right', marginTop: 12, marginBottom: 10 },
  chips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, backgroundColor: C.panel, borderWidth: 1, borderColor: C.border },
  chipActive: { backgroundColor: '#3A3A3A', borderColor: C.purple },
  chipText: { color: C.muted, fontSize: 11 },
  chipTextActive: { color: '#FFFFFF', fontWeight: '800' },
  spyCounter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, marginBottom: 8 },
  counterButton: { width: 38, height: 38, borderRadius: 12, backgroundColor: C.panel2, alignItems: 'center', justifyContent: 'center' },
  counterText: { color: C.text, fontSize: 22 },
  counterValue: { color: C.text, fontSize: 20, fontWeight: '900' },
  note: { color: C.muted, textAlign: 'center', fontSize: 10, lineHeight: 17, marginTop: 13 },
  progressTrack: { height: 4, width: '100%', backgroundColor: C.panel2, borderRadius: 3, marginBottom: 20 },
  progressFill: { height: 4, backgroundColor: C.purple, borderRadius: 3 },
  secretCard: { width: '100%', backgroundColor: C.panel, borderRadius: 25, borderWidth: 1, borderColor: C.border, padding: 24, alignItems: 'center' },
  secretSymbol: { color: C.purple, fontSize: 38, marginBottom: 14 },
  secretTitle: { color: C.text, fontSize: 25, fontWeight: '900', marginBottom: 10 },
  secretDescription: { color: C.muted, fontSize: 12, lineHeight: 21, textAlign: 'center', marginTop: 10, marginBottom: 8 },
  roleTitle: { color: C.green, fontSize: 23, fontWeight: '900', marginBottom: 18 },
  wordLabel: { color: C.muted, fontSize: 11 },
  secretWord: { color: C.text, fontSize: 30, fontWeight: '900', marginTop: 7, marginBottom: 7 },
  discussionCard: { width: '100%', backgroundColor: C.panel, borderRadius: 25, borderWidth: 1, borderColor: C.border, padding: 25, alignItems: 'center', marginBottom: 18 },
  discussionTitle: { color: C.text, fontSize: 24, fontWeight: '900', marginBottom: 14 },
  discussionText: { color: C.muted, fontSize: 13, lineHeight: 24, textAlign: 'center' },
  ruleLine: { width: 45, height: 2, backgroundColor: C.red, marginVertical: 20 },
  ruleText: { color: C.text, fontSize: 13, lineHeight: 23, textAlign: 'center', fontWeight: '700' }
});
