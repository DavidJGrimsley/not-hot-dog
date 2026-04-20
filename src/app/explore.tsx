import { openBrowserAsync } from 'expo-web-browser';
import { Platform, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const INFO_ROWS = [
  { label: 'Model', value: 'EfficientNet-v2-S (quantized)' },
  { label: 'Backend', value: 'ExecuTorch via XNNPACK / Core ML' },
  { label: 'Classes', value: '1,000 ImageNet labels' },
  { label: 'Model size', value: '~10 MB (downloaded on first launch)' },
  { label: 'Internet required', value: 'First launch only' },
];

export default function AboutScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const contentPlatformStyle = Platform.select({
    android: {
      paddingTop: insets.top,
      paddingLeft: insets.left,
      paddingRight: insets.right,
      paddingBottom: insets.bottom + BottomTabInset + Spacing.three,
    },
    web: {
      paddingTop: Spacing.six,
      paddingBottom: Spacing.four,
    },
  });

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.background }]}
      contentInset={{
        ...insets,
        bottom: insets.bottom + BottomTabInset + Spacing.three,
      }}
      contentContainerStyle={[styles.contentContainer, contentPlatformStyle]}>
      <ThemedView style={styles.container}>
        {/* Hero */}
        <ThemedView style={styles.hero}>
          <ThemedText type="title" style={styles.emoji}>
            🌭
          </ThemedText>
          <ThemedText type="subtitle">Not Hot Dog</ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.tagline}>
            As seen on Silicon Valley.{'\n'}Powered by on-device AI.
          </ThemedText>
        </ThemedView>

        {/* Privacy callout */}
        <ThemedView type="backgroundElement" style={styles.privacyCard}>
          <ThemedText type="smallBold">🔒 100% On-Device</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.one }}>
            Your photos never leave your device. No API keys. No servers. No cloud.
            Classification happens entirely on your phone using ExecuTorch.
          </ThemedText>
        </ThemedView>

        {/* Model info table */}
        <ThemedView style={styles.section}>
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionLabel}>
            MODEL INFO
          </ThemedText>
          {INFO_ROWS.map((row, i) => (
            <ThemedView
              key={row.label}
              type={i % 2 === 0 ? 'backgroundElement' : undefined}
              style={styles.infoRow}>
              <ThemedText type="small" themeColor="textSecondary">
                {row.label}
              </ThemedText>
              <ThemedText type="smallBold" style={styles.infoValue}>
                {row.value}
              </ThemedText>
            </ThemedView>
          ))}
        </ThemedView>

        {/* Silicon Valley link */}
        <Pressable
          style={({ pressed }) => [styles.clipButton, pressed && styles.clipButtonPressed]}
          onPress={() =>
            openBrowserAsync('https://www.youtube.com/watch?v=ACmydtFDTGs')
          }>
          <ThemedText type="link">Watch the Silicon Valley clip ↗</ThemedText>
        </Pressable>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  contentContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  container: {
    maxWidth: MaxContentWidth,
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    gap: Spacing.four,
    paddingTop: Spacing.five,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingBottom: Spacing.two,
  },
  emoji: {
    fontSize: 64,
    lineHeight: 72,
  },
  tagline: {
    textAlign: 'center',
    lineHeight: 22,
  },
  privacyCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  section: {
    gap: Spacing.one,
  },
  sectionLabel: {
    letterSpacing: 1,
    marginBottom: Spacing.one,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.one,
  },
  infoValue: {
    textAlign: 'right',
    flex: 1,
    marginLeft: Spacing.three,
  },
  clipButton: {
    alignItems: 'center',
    paddingVertical: Spacing.two,
  },
  clipButtonPressed: {
    opacity: 0.6,
  },
});
