import { View } from 'react-native';
import { T } from './ui';
import { c } from '../lib/theme';

// shortcut: in the phone app a YouTube song shows this note; playing it needs react-native-webview and a new APK build.
export function YouTubeKaraoke({ now }) {
  return (
    <View style={{ marginTop: 14, marginHorizontal: 16, padding: 20, gap: 6, borderRadius: 20, backgroundColor: c.lyricBg, borderWidth: 1, borderColor: c.border }}>
      <T size={16} weight={800}>{now.title}</T>
      <T size={13} color={c.muted} style={{ lineHeight: 19 }}>
        {now.singerName} is singing a YouTube karaoke song. YouTube songs play on the Tomoshibi website for now: open it in your browser to watch and sing along.
      </T>
    </View>
  );
}
