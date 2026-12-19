import React, { useState } from 'react';
import { SafeAreaView, View, TouchableOpacity, StyleSheet, ScrollView, StatusBar, Platform, useWindowDimensions } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { useFonts } from '@expo-google-fonts/vazirmatn/useFonts';
import { Vazirmatn_400Regular } from '@expo-google-fonts/vazirmatn/400Regular';
import { Vazirmatn_700Bold } from '@expo-google-fonts/vazirmatn/700Bold';

import { C } from './src/theme';
import { SoundProvider, useSfx } from './src/sound';
import { Text } from './src/ui';
import { toFa } from './src/utils';
import { GameProps } from './src/types';
import TenGame from './src/games/TenGame';
import SpyGame from './src/games/SpyGame';
import TruthDare from './src/games/TruthDare';
import MostLikely from './src/games/MostLikely';
import NeverGame from './src/games/NeverGame';
import TimeBomb from './src/games/TimeBomb';
import Charades from './src/games/Charades';

type GameDef = {
  id: string;
  title: string;
  desc: string;
  meta: string;
  icon: string;
  Component: React.ComponentType<GameProps>;
};

const GAMES: GameDef[] = [
  { id: 'ten', title: '۱۰ از ۱۰، ولی...', desc: 'عدد رو با یه سناریو به هم‌تیمی‌ات برسون!', meta: '۴ بازیکن · ۲ تیم دونفره', icon: '۱۰', Component: TenGame },
  { id: 'spy', title: 'جاسوس', desc: 'همه یه کلمه دارن؛ جز کسی که نباید بفهمه!', meta: '۳ تا ۱۰ بازیکن · امتیازدهی', icon: '◉', Component: SpyGame },
  { id: 'td', title: 'حقیقت یا جرئت', desc: 'سؤال‌های بامزه و چالش‌های خنده‌دار با نوبت تصادفی.', meta: '۲ تا ۱۰ بازیکن', icon: '◈', Component: TruthDare },
  { id: 'likely', title: 'کی بیشتر احتمال داره؟', desc: 'همه هم‌زمان اشاره می‌کنن؛ ببین کی بدنام‌تره!', meta: '۳ تا ۱۰ بازیکن', icon: '☻', Component: MostLikely },
  { id: 'bomb', title: 'بمب ساعتی', desc: 'گوشی رو زود پاس بده؛ بمب هر لحظه می‌ترکه!', meta: '۲ تا ۱۰ بازیکن', icon: '✹', Component: TimeBomb },
  { id: 'charades', title: 'ایما و اشاره', desc: 'بدون حرف زدن کلمه رو نشون بده تا بقیه حدس بزنن.', meta: '۲ تا ۱۰ بازیکن · تایمر', icon: '✋', Component: Charades },
  { id: 'never', title: 'من هرگز', desc: 'هر کی کار رو کرده باشه یه جون از دست می‌ده.', meta: '۲ تا ۱۰ بازیکن', icon: '♡', Component: NeverGame },
];

function Home({ onOpen }: { onOpen: (id: string) => void }) {
  const { width } = useWindowDimensions();
  const sfx = useSfx();
  const compact = width < 370;
  return (
    <ScrollView contentContainerStyle={[st.homeContent, { paddingHorizontal: compact ? 15 : 22 }]} showsVerticalScrollIndicator={false}>
      <View style={st.homeInner}>
        <View style={st.brandRow}>
          <View style={st.logo}><Text style={st.logoText}>M</Text></View>
          <View>
            <Text style={st.brand}>MADmates</Text>
            <Text style={st.tagline}>جمع رفقا، شروع هرج‌ومرج</Text>
          </View>
        </View>
        <View style={st.hero}>
          <Text style={st.eyebrow}>THE PARTY STARTS HERE</Text>
          <Text style={st.heroTitle}>شبِ بازی،{'\n'}قانونِ خودت.</Text>
          <Text style={st.heroSub}>گوشی رو بچرخون، نوبتی بازی کنین و ببینین آخرش کی لو می‌ره.</Text>
          <View style={st.heroOrb} />
        </View>
        <Text style={st.sectionTitle}>بازی‌ها <Text style={st.sectionCount}>{toFa(String(GAMES.length).padStart(2, '0'))}</Text></Text>
        {GAMES.map(g => (
          <TouchableOpacity key={g.id} style={st.gameCard} activeOpacity={0.85} onPress={() => { sfx.tap(); onOpen(g.id); }}>
            <View style={st.gameIcon}><Text style={st.gameIconText}>{g.icon}</Text></View>
            <View style={st.gameInfo}>
              <Text style={st.gameTitle}>{g.title}</Text>
              <Text style={st.gameDesc}>{g.desc}</Text>
              <Text style={st.gameMeta}>{g.meta}</Text>
            </View>
            <Text style={st.chevron}>‹</Text>
          </TouchableOpacity>
        ))}
        <View style={st.footer}><Text style={st.footerText}>نسخه‌ی آزمایشی ۰.۳ · ساخته‌شده برای دورهمی‌ها</Text></View>
      </View>
    </ScrollView>
  );
}

function Root() {
  const [route, setRoute] = useState<string>('home');
  // One shared player list: type your friends' names once, play any game.
  const [players, setPlayers] = useState(['بازیکن ۱', 'بازیکن ۲', 'بازیکن ۳', 'بازیکن ۴']);

  const game = GAMES.find(g => g.id === route);
  if (game) {
    const Game = game.Component;
    return <Game key={game.id} players={players} setPlayers={setPlayers} onExit={() => setRoute('home')} />;
  }
  return <Home onOpen={setRoute} />;
}

export default function App() {
  const [fontsLoaded] = useFonts({ Vazirmatn_400Regular, Vazirmatn_700Bold });
  return (
    <SafeAreaView style={st.safe}>
      <ExpoStatusBar style="light" />
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      {fontsLoaded ? <SoundProvider><Root /></SoundProvider> : null}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0 },
  homeContent: { paddingTop: 10, paddingBottom: 24, flexGrow: 1 },
  homeInner: { width: '100%', maxWidth: 560, alignSelf: 'center' },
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
  gameIcon: { width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#242424' },
  gameIconText: { color: '#FFFFFF', fontSize: 24, fontWeight: '900' },
  gameInfo: { flex: 1 },
  gameTitle: { color: C.text, textAlign: 'right', fontWeight: '800', fontSize: 17 },
  gameDesc: { color: C.muted, textAlign: 'right', fontSize: 13, marginTop: 5, lineHeight: 19 },
  gameMeta: { color: C.purple, textAlign: 'right', fontSize: 10, marginTop: 7 },
  chevron: { color: C.muted, fontSize: 28 },
  footer: { marginTop: 18, alignItems: 'center' },
  footerText: { color: '#716779', fontSize: 10 },
});
