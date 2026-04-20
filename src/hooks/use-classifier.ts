import { EFFICIENTNET_V2_S_QUANTIZED, useClassification } from 'react-native-executorch';

export type ClassificationResult = {
  isHotdog: boolean;
  confidence: number;
};

export function useClassifier() {
  const classifier = useClassification({ model: EFFICIENTNET_V2_S_QUANTIZED });

  async function classify(imageUri: string): Promise<ClassificationResult> {
    const scores = await classifier.forward(imageUri);
    const entries = Object.entries(scores) as [string, number][];
    const topLabel = entries.reduce((best, curr) => (curr[1] > best[1] ? curr : best))[0];
    const hotdogScore = (scores as Record<string, number>)['HOTDOG'] ?? 0;
    const isHotdog = topLabel === 'HOTDOG' || hotdogScore > 0.15;
    return { isHotdog, confidence: hotdogScore };
  }

  return {
    isReady: classifier.isReady,
    isLoading: !classifier.isReady && !classifier.error,
    downloadProgress: classifier.downloadProgress,
    error: classifier.error,
    classify,
  };
}
