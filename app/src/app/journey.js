import { View } from 'react-native';
import { Scroll, Screen, Section, T, TopBar, Icon } from '../components/ui';
import { Bar, GoalPicker } from '../components/journey';
import { useSession } from '../lib/session';
import { useJourney } from '../lib/useJourney';
import { daysTo, PLAN_MINUTES } from '../lib/journey';
import { c } from '../lib/theme';

// The road to JLPT N5: where you are, what each stage lets you do, and what finishing means.
export default function Journey() {
  const { track } = useSession();
  const { c: list, ms, next, plan, pace, week, streak } = useJourney();
  const mix = PLAN_MINUTES[plan?.minutes || 10];
  const eta = next ? daysTo(next, plan) : null;

  return (
    <Screen>
      <TopBar title="Your JLPT N5 journey" sub={next ? `Stage ${ms.indexOf(next) + 1} of ${ms.length}` : 'N5 complete'} />
      <Scroll>
        <View style={{ backgroundColor: c.lyricBg, borderWidth: 1, borderColor: c.border, borderRadius: 24, padding: 20, gap: 10 }}>
          <T size={13} color={c.muted}>Ready for the JLPT N5</T>
          <T size={44} weight={900}>{list.pct}%</T>
          <Bar ratio={list.pct / 100} />
          <T size={12} color={c.muted}>{list.items.filter((i) => i.done).length} of {list.items.length} parts done</T>
        </View>

        <Section title="Your plan">
          <T size={14} weight={700} color={pace.status === 'ahead' || pace.status === 'on-track' ? c.text : c.lyricEn}>{pace.text}</T>
          <T size={12} color={c.muted}>Each day: {mix.newWords} new words, up to {mix.reviews} reviews, one story, song or conversation, and one phrase out loud.</T>
          <GoalPicker plan={plan} onPick={(p) => track((pr) => ({ ...pr, plan: p }))} />
        </Section>

        <Section title="The road">
          {ms.map((m, i) => {
            const here = m === next;
            return (
              <View key={m.id} style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ alignItems: 'center', width: 32 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: m.done ? c.accent : 'transparent', borderWidth: 2, borderColor: m.done ? c.accent : here ? c.text : c.border }}>
                    {m.done ? <Icon name="check" size={16} /> : <T jp size={14} weight={700} color={here ? c.text : c.muted}>{m.badge}</T>}
                  </View>
                  {i < ms.length - 1 ? <View style={{ width: 2, flex: 1, minHeight: 16, backgroundColor: m.done ? c.accent : c.border }} /> : null}
                </View>
                <View style={{ flex: 1, paddingBottom: 18, gap: 4 }} accessibilityLabel={`${m.title}${m.done ? ', reached' : here ? ', you are here' : ''}`}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <T size={15} weight={800} color={m.done || here ? c.text : c.muted}>{m.title}</T>
                    {here ? <View style={{ backgroundColor: c.text, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}><T size={10} weight={800} color="#000000">YOU ARE HERE</T></View> : null}
                  </View>
                  <T size={12} color={c.muted}>{m.can}</T>
                  {here || m.done ? <Bar ratio={m.ratio} color={m.done ? c.accent : c.text} /> : null}
                  {here ? <T size={12} color={c.lyricEn}>{m.parts.map((p) => `${p.current}/${p.target} ${p.label}`).join(' · ')}{eta ? ` · about ${eta} days at your pace` : ''}</T> : null}
                </View>
              </View>
            );
          })}
          <View style={{ borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: c.border, padding: 14, gap: 2 }}>
            <T size={14} weight={800}>What's next: the JLPT N4 bridge</T>
            <T size={12} color={c.muted}>After N5 the road keeps going: more kanji, longer stories and new songs.</T>
          </View>
        </Section>

        <Section title="What N5 complete means">
          {list.items.map((it) => (
            <View key={it.id} style={{ gap: 4, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 14, padding: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T size={14} weight={700} style={{ flex: 1 }}>{it.label}</T>
                <T size={13} weight={800} color={it.done ? c.accentSoft : c.text}>{it.done ? 'Done' : `${it.current} / ${it.target}`}</T>
              </View>
              <Bar ratio={it.current / it.target} />
              <T size={11} color={c.muted}>{it.rule}</T>
            </View>
          ))}
        </Section>

        <Section title="This week">
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[[week.words, 'words saved'], [week.reviews, 'reviews'], [week.active, 'days practised'], [streak.days, 'day streak']].map(([n, label]) => (
              <View key={label} style={{ flex: 1, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 14, padding: 10, alignItems: 'center' }}>
                <T size={20} weight={900}>{n}</T>
                <T size={11} color={c.muted} style={{ textAlign: 'center' }}>{label}</T>
              </View>
            ))}
          </View>
          <T size={12} color={c.muted}>One missed day a week is a free rest day, and every 3 days of practice earns a freeze for another ({streak.freezes} saved). Missing more just restarts the count. Your progress never goes away.</T>
        </Section>
      </Scroll>
    </Screen>
  );
}
