# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [Unreleased]

## [3.5.7] - 2026-12-29

### Changed (breaking)
- The template is now a skeleton: it launches to a blank start screen with the app's name
- Needs the Syzygy libraries at 3.5.7; the pins stay at 3.5.0 until 3.5.7 is published
- `DI_KEYS.serverConfig` and `authService` are replaced by `apiBaseUrl` and `authProvider`
- `setup.sh` refuses `--id` values that use a `syzygy` or `syzygyhub` package, and names that are a Syzygy package's; the name may be 40 characters long

### Changed
- Minimum iOS 17, Android API 29 and Node.js 22.13.
- Android release builds need JDK 21, because the Android Gradle Plugin 9.3 lint check does not run on JDK 17.
- Android builds use NDK 28.2.13676358
- Tokens are refreshed over https only; a debug build with an `http` server address no longer refreshes
- Debug builds accept an `http` server address only for `localhost` and `127.0.0.1`

### Added
- AI: `FakeLLMProvider` and in-memory memory
- Storage, secure storage, online/offline and analytics registrations
- README guide to the structure and to adding a first feature
- CI builds the native Android and iOS apps

### Removed
- Login, home and settings screens, `AuthService`, demo mode and their tests

## [3.5.0] - 2026-12-26

### Added
- Real login, session restore, token refresh and logout through Services 3.5.0, with Keychain/Keystore storage
- Demo mode for debug builds with no API base URL
- Settings screen, crash reporting hook, placeholder app icons, light and dark launch colours
- `setup.sh --name --id` and a CI job that tests it

### Changed (breaking)
- Libraries are at exactly 3.5.0; screens use Syzygy UI components and follow the system theme
- The auth layer is replaced by `AuthService`; `AuthUseCase`, `AuthRepository` and `LoginViewModel` are gone
- `initDI()` is replaced by `bootstrap()`; `DI_KEYS.storageProvider`, `stateStore`, `authRepository` and `authUseCase` are gone
- Login no longer expects a `user` object, and register and `/auth/me` are removed
- `setup.sh` takes `--name` and `--id` instead of one name
- Android release builds use R8 and are no longer signed with the debug key

### Removed
- The AI layer, `axios`, `zustand`, `@react-native/new-app-screen`, stubs, unused extensions and the CLI patch

### Security
- `npm audit`: no known vulnerabilities (React Native CLI 20.2.0 and updated dependencies)
- Ruby gems updated; one `activesupport` advisory has no release compatible with CocoaPods

## [3.0.0] - 2026-10-06

### Added
- All 5 Syzygy layers declared as dependencies at v3.0.0 (Foundation, Core, Services, AI, UI)
- Core DI Container wiring for Logger, NetworkClient, AuthProvider, StorageProvider, StateStore, EventBus, Router, Scheduler, FeatureFlagProvider, ConfigRegistry, AppLifecycleTracker
- SyzygyThemeProvider wrapping the app root
- Hub reusable CI workflow (rn-ci.yml@main)
- ESLint configuration
- syzygy.yml layer manifest

### Changed
- Package name renamed from Boilerplate to SyzygyBase
- Bundle ID renamed from com.aks.boilerplate to com.syzygyhub.base
- Version set to 3.0.0

### Removed
- Inline CI workflow (rn.yml) replaced by Hub reusable workflow
- Local shadow copies of NetworkClient, ApiError, SecureStorage, designSystem files
- Hand-rolled service locator (AppModule.ts) replaced by Core DI Container

[Unreleased]: https://github.com/Syzygy-Hub/syzygy-base-rn/compare/3.5.7...HEAD
[3.5.7]: https://github.com/Syzygy-Hub/syzygy-base-rn/compare/3.5.0...3.5.7
[3.5.0]: https://github.com/Syzygy-Hub/syzygy-base-rn/compare/3.0.0...3.5.0
[3.0.0]: https://github.com/Syzygy-Hub/syzygy-base-rn/releases/tag/3.0.0
