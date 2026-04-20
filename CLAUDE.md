# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
expo start          # Start dev server (scan QR for device, press i/a for simulator)
expo start --ios    # Launch iOS simulator directly
expo start --android # Launch Android emulator directly
expo start --web    # Start web version
expo lint           # Run ESLint
```

No test suite is configured yet. Expo recommends Jest — see their "Unit Testing with Jest" guide to add it.

## Architecture

**Stack**: React 19 + React Native 0.83 + Expo SDK 55 + TypeScript 5.9 (strict)

**Routing**: Expo Router with file-based routing under `src/app/`. The root layout (`src/app/_layout.tsx`) wraps the app with theme context and renders `AppTabs` for bottom tab navigation. Typed routes are enabled (`typedRoutes` experiment).

**Path aliases**: `@/*` maps to `src/*`, `@/assets/*` maps to `assets/*`.

**Platform-specific code**: Use `.web.tsx` / `.native.ts` file suffixes for platform overrides (e.g., `animated-icon.web.tsx`, `app-tabs.web.tsx`, `use-color-scheme.web.ts`).

**Theming**: `src/constants/theme.ts` defines color palettes, spacing scale, and typography presets. Components consume theme via the `useTheme()` hook. `ThemedText` and `ThemedView` are the base-level themed primitives.

**Animations**: react-native-reanimated 4.x with the Keyframe API and worklets. Web animations fall back to CSS (`.module.css` files).

**Tabs**: `NativeTabs` from `expo-router/unstable-native-tabs` — native rendering on iOS/Android, custom on web.

## Project Context

`Project/not-hot-dog-research.md` is a 29KB research document describing the intended feature: an on-device binary hot dog classifier using PyTorch + ExecuTorch + react-native-executorch with MobileNetV2 transfer learning. **This is not yet implemented** — the current app is a working Expo template with two placeholder screens (Home, Explore).

`expo-camera` is already installed as a dependency in anticipation of the image capture workflow.
