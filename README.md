[![React Native](https://img.shields.io/badge/React%20Native-TypeScript-7F77DD?style=flat)](https://reactnative.dev/) [![TypeScript](https://img.shields.io/badge/TypeScript-5.8-1D9E75?logo=typescript&logoColor=white&style=flat)](https://typescriptlang.org) [![CI](https://img.shields.io/github/actions/workflow/status/Syzygy-Hub/syzygy-base-rn/ci.yml?label=ci&style=flat)](https://github.com/Syzygy-Hub/syzygy-base-rn/actions/workflows/ci.yml) [![Version](https://img.shields.io/badge/version-3.5.7-D85A30?style=flat)](https://github.com/Syzygy-Hub/syzygy-base-rn/releases) [![License](https://img.shields.io/badge/License-MIT-green?style=flat)](LICENSE)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Syzygy-Hub/.github/main/brand/assets/banners/syzygy-banner-dark-1200.png">
  <img src="https://raw.githubusercontent.com/Syzygy-Hub/.github/main/brand/assets/banners/syzygy-banner-light-1200.png" alt="Syzygy" width="600">
</picture>

# syzygy-base-rn

A React Native (TypeScript) app skeleton for iOS and Android on the Syzygy libraries. It launches to one blank screen with the app's name and nothing else: no sign-in, no features, no requests. Everything a first feature needs is already wired: configuration, logging, crash reporting, storage, network, auth, analytics, the Core pieces, AI (a fake provider) and navigation.

For a full app grown from this skeleton (sign-in, home, settings, AI chat), see [syzygy-example-rn](https://github.com/Syzygy-Hub/syzygy-example-rn).

## About

The skeleton keeps what every app needs and nothing that is a feature. `AppModule.ts` is the one place that chooses implementations, so you can swap a fake or in-memory piece for your own without touching screens.

## Platforms

| Platform | Min Version | Package Manager | Status |
|---|---|---|---|
| React Native (iOS, Android) | iOS 17+, Android 10+ (API 29) | npm | ✅ Supported |

## Requirements

- iOS 17+, Android 10+ (API 29)
- Node.js 22.13+
- Xcode and Ruby with Bundler (iOS), Android Studio with JDK 21+ (Android; release builds fail on JDK 17)

## Installation

```sh
git clone https://github.com/Syzygy-Hub/syzygy-base-rn.git
cd syzygy-base-rn
./setup.sh --name "My App" --id com.example.myapp
npm run ios       # installs packages, gems and pods, then runs
npm run android
```

`setup.sh` changes the display name and the bundle/application id, and renames the iOS project and Android package folders. The name may use letters, digits and spaces, 40 characters at most, and may not be the name of a Syzygy package; the id uses lowercase letters and digits, and may not use a `syzygy` or `syzygyhub` package. It works once, on a fresh copy.

### Before 3.5.7 is published

`package.json` pins the libraries at 3.5.0, and this code needs 3.5.7. To build with local 3.5.7 copies, run `npm pack` in each of the five library repos, then install all the archives in one command:

```sh
npm install --no-save ../packs/syzygy-{foundation,core,services,ui,ai}-rn-3.5.7.tgz
```

This is off unless you run it: nothing in the project changes. A later `npm install` goes back to the pins, and `npm run ios` or `npm run android` run `npm install`, so afterwards start with `npx react-native run-ios` or `run-android` (on iOS, run `pod install` in `ios` first).

## Architecture

### Folder structure

| Path | Contents |
|------|----------|
| `App.tsx` | Start-up, theme and navigation root |
| `src/di/AppModule.ts` | The composition root: every registration |
| `src/config` | API base URLs |
| `src/crash` | Crash reporting hook (no vendor) |
| `src/storage` | Keychain/Keystore adapter for tokens and secrets |
| `src/navigation` | Navigator and the blank start screen |
| `src/features` | Empty: one folder per feature goes here |
| `src/__tests__` | Tests |
| `android`, `ios` | Native projects |
| `patches` | `patch-package` fix for `react-native-keychain` |

The layers point one way: screens use features, features use what the composition root registers, and only `AppModule.ts` knows which implementation that is. Foundation holds the contracts; Core, Services, UI and AI implement them.

### Start-up order

1. `index.js` registers `App`.
2. `App` calls `bootstrap()`, which registers everything, starts lifecycle tracking and restores a stored session.
3. In the same pass, `App` installs the crash hook: uncaught JavaScript errors reach the crash reporter. Native iOS and Android crashes are not caught; use your vendor's native SDK for those.
4. A loading view shows until the restore ends, then the navigator shows the start screen.

## Contents

### What is registered, and why

Resolve with `AppContainer.resolve<Type>(DI_KEYS.name)`. Instances are created on first use and shared.

| Key | What it is | Why |
|-----|------------|-----|
| `logger` | Core `Logger` | Console in debug builds, silent in release |
| `configRegistry` | Core `ConfigRegistry` | Values per environment |
| `apiBaseUrl` | `string` | The URL in use; empty when not configured |
| `crashReporter` | `NoopCrashReporter` | Replace with your vendor's `CrashReporter` |
| `storage` | `InMemoryStorageProvider` | Plain data. In memory only: register a persistent `StorageProvider` to keep it |
| `secureStore` | Keychain adapter | What Services needs from the app to store secrets |
| `secureStorage` | `SecureStorageProvider` | Typed access to secrets |
| `networkClient` | `FetchNetworkClient` | Requests without a token |
| `authProvider` | `JWTAuthProvider` | Session and tokens. Refreshes only when a base URL is set |
| `apiClient` | `AuthenticatedNetworkClient` | Your API calls: adds the token to requests to your https host |
| `connectivity` | `ReportedConnectivityProvider` | Online/offline; `unknown` until you call `report` (no native detector is shipped) |
| `analytics` | `AnalyticsProvider` | Console in debug builds, dropped in release |
| `eventBus`, `featureFlagProvider`, `scheduler`, `appLifecycleTracker`, `router` | Core pieces | Ready for your first feature, see below |
| `llmProvider` | `FakeLLMProvider` | AI replies with no key or network |
| `memoryManager` | `InMemoryMemoryManager` | AI memory, in memory only |

### Libraries

[Foundation](https://github.com/Syzygy-Hub/syzygy-foundation-rn), [Core](https://github.com/Syzygy-Hub/syzygy-core-rn), [Services](https://github.com/Syzygy-Hub/syzygy-services-rn), [UI](https://github.com/Syzygy-Hub/syzygy-ui-rn) and [AI](https://github.com/Syzygy-Hub/syzygy-ai-rn). See [CHANGELOG.md](CHANGELOG.md).

## Usage

### Core pieces

Event bus: features talk without knowing each other.

```ts
// src/features/examples/events.ts
import { createEventChannel, EventBus } from 'syzygy-core-rn';

import { AppContainer, DI_KEYS } from '../../di/AppModule';

const noteAdded = createEventChannel<{ text: string }>('note:added');

export function announceNote(onNote: (text: string) => void): void {
  const bus = AppContainer.resolve<EventBus>(DI_KEYS.eventBus);
  const subscription = bus.subscribe(noteAdded, (event) => {
    onNote(event.text);
    subscription.cancel();
  });
  bus.publish(noteAdded, { text: 'Buy tea' });
}
```

Configuration registry: typed values, optionally per environment.

```ts
// src/features/examples/config.ts
import { ConfigRegistry } from 'syzygy-core-rn';
import type { ConfigKey } from 'syzygy-core-rn';

import { AppContainer, DI_KEYS } from '../../di/AppModule';

const pageSize: ConfigKey<number> = { name: 'pageSize', defaultValue: 20 };

export function readPageSize(): number {
  return AppContainer.resolve<ConfigRegistry>(DI_KEYS.configRegistry).get(pageSize);
}
```

Feature flags: switch unfinished work off.

```ts
// src/features/examples/flags.ts
import { InMemoryFeatureFlagProvider } from 'syzygy-core-rn';
import type { FeatureFlag } from 'syzygy-core-rn';

import { AppContainer, DI_KEYS } from '../../di/AppModule';

const newEditor: FeatureFlag<boolean> = { key: 'newEditor', defaultValue: false };

export function enableNewEditor(): boolean {
  const flags = AppContainer.resolve<InMemoryFeatureFlagProvider>(DI_KEYS.featureFlagProvider);
  flags.setOverride(newEditor, true);
  return flags.value(newEditor);
}
```

Scheduler: delayed work you can cancel.

```ts
// src/features/examples/later.ts
import type { SchedulerProtocol } from 'syzygy-core-rn';

import { AppContainer, DI_KEYS } from '../../di/AppModule';

/** Returns a function that cancels the save. */
export function saveLater(save: () => void): () => void {
  const scheduler = AppContainer.resolve<SchedulerProtocol>(DI_KEYS.scheduler);
  const task = scheduler.schedule(500, save);
  return () => task.cancel();
}
```

Lifecycle tracker: it already follows React Native's `AppState`.

```ts
// src/features/examples/lifecycle.ts
import { AppLifecycleState, AppLifecycleTracker } from 'syzygy-core-rn';

import { AppContainer, DI_KEYS } from '../../di/AppModule';

export function onBackground(run: () => void): () => void {
  const tracker = AppContainer.resolve<AppLifecycleTracker>(DI_KEYS.appLifecycleTracker);
  const observer = {
    onLifecycleChange: (state: AppLifecycleState): void => {
      if (state === AppLifecycleState.Background) run();
    },
  };
  tracker.addObserver(observer);
  return () => tracker.removeObserver(observer);
}
```

Router: a navigation stack and guards your logic can use without React. The screens on display are driven by React Navigation in `src/navigation`; connect the two there if a feature needs it.

```ts
// src/features/examples/routes.ts
import { Router } from 'syzygy-core-rn';

import { AppContainer, DI_KEYS } from '../../di/AppModule';

export function openNote(id: string): boolean {
  const router = AppContainer.resolve<Router>(DI_KEYS.router);
  router.addGuard({ canNavigate: (to) => to.path !== '/admin' });
  return router.push({ path: '/note', parameters: { id } });
}
```

### Configuration

Set the URLs in [`src/config/environment.ts`](src/config/environment.ts): `development` is used by debug builds, `production` by release builds. Release builds accept `https` only; debug builds also accept `http` to `localhost` and `127.0.0.1` (from an Android emulator, run `adb reverse tcp:8080 tcp:8080` first). The access token is only ever attached over `https`, so `apiClient` sends none to an `http` address. With no URL the app still launches, and auth never refreshes.

Once set to an https address, `authProvider` refreshes with `POST {base}/auth/refresh` (form `grant_type=refresh_token&refresh_token=…`), expecting `{"access_token", "refresh_token", "expires_in"}`. After your own sign-in request, hand the token to `authProvider.authenticate(token)`.

The AI provider is chosen in one line of `AppModule.ts`. Do not put a provider API key in the app: see [syzygy-ai-rn](https://github.com/Syzygy-Hub/syzygy-ai-rn#api-keys).

### Add your first feature

A list of notes, in five steps.

### 1. State

```ts
// src/features/notes/notes.ts
import { createStorageKey, LoadState } from 'syzygy-foundation-rn';
import type { StorageProvider, SyzygyStorageError } from 'syzygy-foundation-rn';

const notesKey = createStorageKey<string[]>('notes', []);

export class Notes {
  private state = LoadState.loading<string[]>();
  private readonly listeners = new Set<() => void>();

  constructor(private readonly storage: StorageProvider) {}

  readonly getState = (): LoadState<string[]> => this.state;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly load = async (): Promise<void> => {
    this.update(this.state.startLoading());
    try {
      const notes = (await this.storage.get(notesKey)) ?? [];
      this.update(this.state.succeed(notes, notes.length === 0));
    } catch (error) {
      this.update(this.state.fail(error as SyzygyStorageError));
    }
  };

  async add(text: string): Promise<void> {
    const notes = (await this.storage.get(notesKey)) ?? [];
    await this.storage.set([...notes, text], notesKey);
    await this.load();
  }

  private update(state: LoadState<string[]>): void {
    this.state = state;
    this.listeners.forEach((listener) => listener());
  }
}
```

### 2. Screen

```tsx
// src/features/notes/NotesScreen.tsx
import React, { useEffect, useSyncExternalStore } from 'react';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LoadStateView, PrimaryButton, useSyzygyTheme } from 'syzygy-ui-rn';

import { AppContainer, DI_KEYS } from '../../di/AppModule';

import type { Notes } from './notes';

export function NotesScreen(): React.JSX.Element {
  const notes = AppContainer.resolve<Notes>(DI_KEYS.notes);
  const state = useSyncExternalStore(notes.subscribe, notes.getState);
  const { colors } = useSyzygyTheme().theme;

  useEffect(() => {
    notes.load();
  }, [notes]);

  return (
    <SafeAreaView style={styles.screen}>
      <LoadStateView
        state={state}
        retry={notes.load}
        content={(items) =>
          items.map((item, index) => (
            <Text key={index} style={{ color: colors.textPrimary }}>
              {item}
            </Text>
          ))
        }
      />
      <PrimaryButton title="Add note" onPress={() => notes.add('Buy tea')} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16 },
});
```

### 3. Registration

In `src/di/AppModule.ts`, add `notes: 'notes',` to `DI_KEYS`, import `{ Notes }` from `'../features/notes/notes'` and `type { StorageProvider }` from `'syzygy-foundation-rn'`, and register it at the end of `registerDependencies`:

```ts
singleton(DI_KEYS.notes, (c) => new Notes(c.resolve<StorageProvider>(DI_KEYS.storage)));
```

### 4. Route

In `src/navigation/AppNavigator.tsx`, import `{ NotesScreen }` from `'../features/notes/NotesScreen'`, add `Notes: undefined;` to `RootStackParamList`, add the screen, and set `initialRouteName="Notes"` on `Stack.Navigator` to open it first:

```tsx
<Stack.Screen name="Notes" component={NotesScreen} />
```

### 5. Test

The first test in `App.test.tsx` expects the blank start screen; update it once the app opens on your own screen.

```ts
// src/__tests__/notes.test.ts
import { AppContainer, DI_KEYS, registerDependencies } from '../di/AppModule';
import type { Notes } from '../features/notes/notes';

afterEach(() => AppContainer.resetRegistrations());

it('adds a note', async () => {
  registerDependencies();
  const notes = AppContainer.resolve<Notes>(DI_KEYS.notes);
  await notes.load();
  expect(notes.getState().status).toBe('empty');

  await notes.add('Buy tea');
  expect(notes.getState().value).toEqual(['Buy tea']);
});
```

### Release builds

- **Android:** R8 is on; keep rules are in `android/app/proguard-rules.pro`. The release build is unsigned until you set `UPLOAD_STORE_FILE`, `UPLOAD_STORE_PASSWORD`, `UPLOAD_KEY_ALIAS` and `UPLOAD_KEY_PASSWORD` in `~/.gradle/gradle.properties`. Never commit a key or password.
- **iOS:** select your development team in Xcode (none is set).
- **Icons:** replace the placeholders in `ios/SyzygyBase/Images.xcassets` and `android/app/src/main/res/mipmap-*`.
- **Crashes:** implement `CrashReporter` and register it instead of `NoopCrashReporter`.
- Release builds write no logs.

### Checks

```sh
npm run typecheck
npm run lint
npm test
```

## Contributing

Contributions are welcome. Please follow the [Syzygy engineering standards](https://github.com/Syzygy-Hub/.github/tree/main/engineering/standards) when submitting pull requests.

## Releases

Releases follow a tag-based flow:

1. Create branch `release/X.X.X`
2. Bump version in manifest and `syzygy.yml`
3. Update `CHANGELOG.md`
4. Open PR → `main`, get approval and merge
5. Push the version tag: `git tag X.X.X && git push origin X.X.X`
6. CI validates the tag and creates the GitHub Release automatically. Registry publishing depends on the platform; see the release standard.

See the [Syzygy Release Standard](https://github.com/Syzygy-Hub/.github/blob/main/engineering/standards/release-standard.md) for full details.

## License

MIT, [Ayush Kumar Sethi](https://github.com/aks5686). See [LICENSE](LICENSE).
