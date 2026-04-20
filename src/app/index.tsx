import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useClassifier } from '@/hooks/use-classifier';

type ScreenState = 'camera' | 'classifying' | 'result';

type Result = { isHotdog: boolean; confidence: number };

export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [screenState, setScreenState] = useState<ScreenState>('camera');
  const [result, setResult] = useState<Result | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const cameraRef = useRef<CameraView>(null);
  const classifier = useClassifier();

  async function handleCapture() {
    if (!cameraRef.current || !classifier.isReady) return;
    setCaptureError(null);
    setScreenState('classifying');
    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: false });
      if (!photo) throw new Error('No photo captured');
      const classification = await classifier.classify(photo.uri);
      setResult(classification);
      setScreenState('result');
    } catch {
      setCaptureError('Something went wrong. Try again.');
      setScreenState('camera');
    }
  }

  function handleScanAgain() {
    setResult(null);
    setScreenState('camera');
  }

  // Model loading / error
  if (classifier.error) {
    return (
      <ThemedView style={styles.centeredFill}>
        <ThemedText type="subtitle" style={styles.centeredText}>
          Failed to load model
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.centeredText}>
          {classifier.error.message}
        </ThemedText>
      </ThemedView>
    );
  }

  if (classifier.isLoading) {
    const pct = Math.round(classifier.downloadProgress * 100);
    return (
      <ThemedView style={styles.centeredFill}>
        <ActivityIndicator size="large" />
        <ThemedText style={[styles.centeredText, { marginTop: Spacing.three }]}>
          {pct > 0 ? `Downloading model… ${pct}%` : 'Loading model…'}
        </ThemedText>
      </ThemedView>
    );
  }

  // Camera permission not yet determined
  if (!permission) {
    return <ThemedView style={styles.centeredFill} />;
  }

  // Permission denied
  if (!permission.granted) {
    return (
      <ThemedView style={styles.centeredFill}>
        <ThemedText type="subtitle" style={styles.centeredText}>
          Camera access needed
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={[styles.centeredText, { marginTop: Spacing.two }]}>
          Grant camera permission to scan food.
        </ThemedText>
        {permission.canAskAgain ? (
          <Pressable style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.permissionButton} onPress={() => Linking.openSettings()}>
            <Text style={styles.permissionButtonText}>Open Settings</Text>
          </Pressable>
        )}
      </ThemedView>
    );
  }

  const bottomPadding = insets.bottom + BottomTabInset + Spacing.four;

  return (
    <View style={styles.fill}>
      <CameraView ref={cameraRef} style={styles.fill} facing="back" />

      {/* App title */}
      <View style={[styles.topOverlay, { paddingTop: insets.top + Spacing.three }]}>
        <Text style={styles.appTitle}>Not Hot Dog</Text>
      </View>

      {/* Capture error */}
      {captureError && (
        <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.errorBanner}>
          <Text style={styles.errorText}>{captureError}</Text>
        </Animated.View>
      )}

      {/* Capture button (hidden during classifying/result) */}
      {screenState === 'camera' && (
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          style={[styles.bottomOverlay, { paddingBottom: bottomPadding }]}>
          <Pressable
            style={({ pressed }) => [styles.captureButton, pressed && styles.captureButtonPressed]}
            onPress={handleCapture}
          />
        </Animated.View>
      )}

      {/* Classifying spinner */}
      {screenState === 'classifying' && (
        <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.classifyingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.classifyingText}>Analyzing…</Text>
        </Animated.View>
      )}

      {/* Result overlay */}
      {screenState === 'result' && result && (
        <Animated.View
          entering={SlideInDown.duration(300)}
          exiting={SlideOutDown.duration(200)}
          style={[
            styles.resultOverlay,
            { backgroundColor: result.isHotdog ? '#1DB954' : '#E53935' },
            { paddingBottom: bottomPadding },
          ]}>
          <Text style={styles.verdictText}>{result.isHotdog ? 'Hot Dog!' : 'Not Hot Dog!'}</Text>
          <Text style={styles.confidenceText}>
            {result.isHotdog
              ? `${Math.round(result.confidence * 100)}% confidence`
              : 'Definitely not a hot dog'}
          </Text>
          <Pressable
            style={({ pressed }) => [styles.scanAgainButton, pressed && styles.scanAgainPressed]}
            onPress={handleScanAgain}>
            <Text style={styles.scanAgainText}>Scan Again</Text>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: '#000',
  },
  centeredFill: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
  },
  centeredText: {
    textAlign: 'center',
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  appTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#fff',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.5)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 8,
  },
  captureButtonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.95 }],
  },
  classifyingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.three,
  },
  classifyingText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  resultOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: Spacing.five,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    gap: Spacing.two,
    borderTopLeftRadius: Spacing.four,
    borderTopRightRadius: Spacing.four,
  },
  verdictText: {
    color: '#fff',
    fontSize: 42,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  confidenceText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 16,
    fontWeight: '500',
  },
  scanAgainButton: {
    marginTop: Spacing.three,
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.two,
    borderRadius: 100,
  },
  scanAgainPressed: {
    opacity: 0.7,
  },
  scanAgainText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  errorBanner: {
    position: 'absolute',
    top: 100,
    left: Spacing.four,
    right: Spacing.four,
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: Spacing.two,
    padding: Spacing.three,
  },
  errorText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 14,
  },
  permissionButton: {
    marginTop: Spacing.four,
    backgroundColor: '#208AEF',
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.two,
    borderRadius: 100,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
