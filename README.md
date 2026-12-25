[![React Native](https://img.shields.io/badge/React%20Native-TypeScript-7F77DD?style=flat)](https://reactnative.dev/) [![TypeScript](https://img.shields.io/badge/TypeScript-5.0-1D9E75?logo=typescript&logoColor=white&style=flat)](https://typescriptlang.org) [![CI](https://img.shields.io/github/actions/workflow/status/Syzygy-Hub/syzygy-base-rn/ci.yml?label=ci&style=flat)](https://github.com/Syzygy-Hub/syzygy-base-rn/actions/workflows/ci.yml) [![Version](https://img.shields.io/badge/version-3.5.0-D85A30?style=flat)](https://github.com/Syzygy-Hub/syzygy-base-rn/releases) [![License](https://img.shields.io/badge/License-MIT-green?style=flat)](LICENSE)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Syzygy-Hub/.github/main/brand/assets/banners/syzygy-banner-dark-1200.png">
  <img src="https://raw.githubusercontent.com/Syzygy-Hub/.github/main/brand/assets/banners/syzygy-banner-light-1200.png" alt="Syzygy" width="600">
</picture>

# syzygy-base-rn

# syzygy-base-rn

React Native (TypeScript) app template for iOS and Android, built on the Syzygy Foundation, Core, Services and UI libraries: login, home and settings screens, dependency injection, secure session storage and release setup.

## Requirements

- iOS 15.1+, Android 7.0+ (API 24)
- Node.js 22.11+
- Xcode and Ruby with Bundler (iOS), Android Studio with JDK 17+ (Android)

## Getting started

```sh
git clone https://github.com/Syzygy-Hub/syzygy-base-rn.git
cd syzygy-base-rn
./setup.sh --name "My App" --id com.example.myapp
npm run ios       # installs packages, gems and pods, then runs
npm run android
```

`setup.sh` changes the display name and the bundle/application id, and renames the iOS project and Android package folders. The name may use letters, digits and spaces; the id uses lowercase letters and digits. It works once, on a fresh copy.

### Demo login

A debug build with no API base URL runs in **demo mode**. Sign in with `demo@syzygy.dev` / `demo1234`. The fake server is not part of release bundles.

## Connect your server

Set the URLs in [`src/config/environment.ts`](src/config/environment.ts): `development` is used by debug builds, `production` by release builds. Use https: release builds accept nothing else, and tokens are only added to https requests. A release build without a URL refuses login with "API base URL not configured".

| Request | Body | Response |
|---------|------|----------|
| `POST {base}/auth/login` | JSON `{"email", "password"}` | `{"access_token", "refresh_token", "expires_in"}`; 400, 401 or 403 for wrong credentials |
| `POST {base}/auth/refresh` | form `grant_type=refresh_token&refresh_token=…` | same shape; 400 or 401 ends the session |
| `POST {base}/auth/logout` | none, `Authorization: Bearer <access token>` | ignored; local logout always succeeds |

For your own API calls, resolve `DI_KEYS.apiClient`: it adds the token, refreshes it and returns to the login screen if the refresh is rejected.

```ts
import { createNetworkRequest } from 'syzygy-foundation-rn';
import type { AuthenticatedNetworkClient } from 'syzygy-services-rn';

import { AppContainer, DI_KEYS } from './src/di/AppModule';

const api = AppContainer.resolve<AuthenticatedNetworkClient>(DI_KEYS.apiClient);
await api.execute(
  createNetworkRequest({ url: 'https://api.example.com/me', method: 'GET', headers: {} }),
);
```

## Folders

| Path | Contents |
|------|----------|
| `src/config` | API base URLs and server mode |
| `src/crash` | Crash reporting hook (no vendor) |
| `src/di` | Dependency registration and startup |
| `src/features` | `auth`, `home`, `settings` |
| `src/navigation` | Navigator driven by the auth state |
| `src/__tests__` | Tests |
| `android`, `ios` | Native projects |
| `patches` | `patch-package` fix for `react-native-keychain` |

## Release

- **Android:** R8 is on; keep rules are in `android/app/proguard-rules.pro`. The release build is unsigned until you set `UPLOAD_STORE_FILE`, `UPLOAD_STORE_PASSWORD`, `UPLOAD_KEY_ALIAS` and `UPLOAD_KEY_PASSWORD` in `~/.gradle/gradle.properties`. Never commit a key or password.
- **iOS:** select your development team in Xcode (none is set).
- **Icons:** replace the placeholders in `ios/SyzygyBase/Images.xcassets` and `android/app/src/main/res/mipmap-*`.
- **Crashes:** implement `CrashReporter` and register it instead of `NoopCrashReporter`.
- Release builds write no logs.

## Checks

```sh
npm run typecheck
npm run lint
npm test
```

## Libraries

[Foundation](https://github.com/Syzygy-Hub/syzygy-foundation-rn), [Core](https://github.com/Syzygy-Hub/syzygy-core-rn), [Services](https://github.com/Syzygy-Hub/syzygy-services-rn) and [UI](https://github.com/Syzygy-Hub/syzygy-ui-rn), all at 3.5.0. See [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE). Copyright (c) 2026 [Ayush Kumar Sethi](https://github.com/aks5686).
