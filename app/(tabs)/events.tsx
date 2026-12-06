import { useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors, spacing } from '@/theme';

const EVENTS_URL = 'https://taai.net.au/events/';

export default function Events() {
  const [failed, setFailed] = useState(false);
  return (
    <SafeAreaView style={styles.container}>
      <WebView
        source={{ uri: EVENTS_URL }}
        style={styles.webView}
        startInLoadingState
        renderLoading={() => <ActivityIndicator style={styles.center} color={colors.primary} />}
        onLoadStart={() => setFailed(false)}
        onError={() => setFailed(true)}
        onHttpError={({ nativeEvent }) => {
          if (nativeEvent.url === EVENTS_URL && nativeEvent.statusCode >= 400) setFailed(true);
        }}
        renderError={() => (
          <View style={styles.center}>
            <Text style={styles.error}>
              Events could not be loaded. Check your connection and try again.
            </Text>
          </View>
        )}
      />
      {failed ? <Text style={styles.hint}>TAAI events: {EVENTS_URL}</Text> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  webView: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  error: { color: colors.textSecondary, textAlign: 'center', padding: spacing.xl },
  hint: { color: colors.textMuted, textAlign: 'center', padding: spacing.sm },
});
