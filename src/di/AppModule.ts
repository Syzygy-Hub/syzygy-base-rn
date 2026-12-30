/**
 * The composition root: every dependency is registered here, and nowhere else.
 * `bootstrap()` is awaited before the first screen is shown. Nothing here sends
 * anything over the network.
 */
import { AppState } from 'react-native';
import { FakeLLMProvider, InMemoryMemoryManager } from 'syzygy-ai-rn';
import type { LLMProvider } from 'syzygy-ai-rn';
import {
  AppLifecycleTracker,
  ConfigRegistry,
  ConsoleLogDestination,
  Container,
  DefaultScheduler,
  EventBus,
  InMemoryFeatureFlagProvider,
  Lifetime,
  Logger,
  LogLevel,
  Router,
} from 'syzygy-core-rn';
import type { AnalyticsProvider } from 'syzygy-foundation-rn';
import {
  AuthenticatedNetworkClient,
  FetchNetworkClient,
  JWTAuthProvider,
  ReportedConnectivityProvider,
  SecureStorageProvider,
} from 'syzygy-services-rn';
import type { CrashReporter, FetchFunction, SecureStoreAdapter } from 'syzygy-services-rn';
import { ConsoleAnalyticsProvider, InMemoryStorageProvider } from 'syzygy-services-rn/testing';

import { API_BASE_URLS, apiBaseUrlKey, createConfig } from '../config/environment';
import { isHttps, resolveBaseUrl } from '../config/server';
import { NoopCrashReporter } from '../crash/crashReporting';
import { keychainSecureStore } from '../storage/keychainSecureStore';

export const AppContainer = new Container();

export const DI_KEYS = {
  logger: 'logger',
  configRegistry: 'configRegistry',
  apiBaseUrl: 'apiBaseUrl',
  crashReporter: 'crashReporter',
  storage: 'storage',
  secureStore: 'secureStore',
  secureStorage: 'secureStorage',
  networkClient: 'networkClient',
  authProvider: 'authProvider',
  apiClient: 'apiClient',
  connectivity: 'connectivity',
  analytics: 'analytics',
  eventBus: 'eventBus',
  featureFlagProvider: 'featureFlagProvider',
  scheduler: 'scheduler',
  appLifecycleTracker: 'appLifecycleTracker',
  router: 'router',
  llmProvider: 'llmProvider',
  memoryManager: 'memoryManager',
} as const;

/** Replacements used by tests. */
export interface AppOverrides {
  isDebug?: boolean;
  apiBaseUrls?: typeof API_BASE_URLS;
  secureStore?: SecureStoreAdapter;
  fetch?: FetchFunction;
}

/** Drops analytics events. Release builds use it until you register your own. */
const silentAnalytics: AnalyticsProvider = {
  track() {},
  identify() {},
  reset() {},
};

export function registerDependencies(overrides: AppOverrides = {}): void {
  const isDebug = overrides.isDebug ?? __DEV__;

  const singleton = <T>(key: string, factory: (container: Container) => T): void =>
    AppContainer.register(key, Lifetime.Singleton, factory);

  // Logging, configuration and crash reporting.
  singleton(DI_KEYS.logger, () => {
    const logger = new Logger();
    // No destination in release: nothing is logged.
    if (isDebug) {
      logger.addDestination(new ConsoleLogDestination(), LogLevel.Debug);
    }
    return logger;
  });
  singleton(DI_KEYS.configRegistry, () => createConfig(isDebug, overrides.apiBaseUrls));
  singleton(DI_KEYS.apiBaseUrl, (c) =>
    resolveBaseUrl(
      c.resolve<ConfigRegistry>(DI_KEYS.configRegistry).get(apiBaseUrlKey),
      isDebug,
    ),
  );
  singleton<CrashReporter>(DI_KEYS.crashReporter, () => new NoopCrashReporter());

  // Storage. `storage` is in memory only: register a persistent one for data to keep.
  singleton(DI_KEYS.storage, () => new InMemoryStorageProvider());
  singleton(DI_KEYS.secureStore, () => overrides.secureStore ?? keychainSecureStore);
  singleton(
    DI_KEYS.secureStorage,
    (c) => new SecureStorageProvider(c.resolve<SecureStoreAdapter>(DI_KEYS.secureStore)),
  );

  // Network and auth.
  singleton(
    DI_KEYS.networkClient,
    (c) =>
      new FetchNetworkClient({
        fetch: overrides.fetch,
        logger: isDebug ? c.resolve<Logger>(DI_KEYS.logger) : undefined,
      }),
  );
  singleton(DI_KEYS.authProvider, (c) => {
    const baseUrl = c.resolve<string>(DI_KEYS.apiBaseUrl);
    return new JWTAuthProvider({
      secureStore: c.resolve<SecureStoreAdapter>(DI_KEYS.secureStore),
      // Without an https address there is nothing to refresh against.
      refresh: isHttps(baseUrl) ? { endpoint: `${baseUrl}/auth/refresh` } : undefined,
      network: c.resolve<FetchNetworkClient>(DI_KEYS.networkClient),
      logger: c.resolve<Logger>(DI_KEYS.logger),
    });
  });
  // Use this client for your own API calls: it adds the token and refreshes it.
  singleton(DI_KEYS.apiClient, (c) => {
    const baseUrl = c.resolve<string>(DI_KEYS.apiBaseUrl);
    const host = /^https:\/\/([^/:?#]+)/i.exec(baseUrl)?.[1];
    return new AuthenticatedNetworkClient(
      c.resolve<FetchNetworkClient>(DI_KEYS.networkClient),
      c.resolve<JWTAuthProvider>(DI_KEYS.authProvider),
      host ? [host] : [],
    );
  });

  // Online/offline: `unknown` until the app reports a state.
  singleton(DI_KEYS.connectivity, () => new ReportedConnectivityProvider());
  singleton<AnalyticsProvider>(DI_KEYS.analytics, () =>
    isDebug ? new ConsoleAnalyticsProvider() : silentAnalytics,
  );

  // Core pieces.
  singleton(DI_KEYS.eventBus, () => new EventBus());
  singleton(DI_KEYS.featureFlagProvider, () => new InMemoryFeatureFlagProvider());
  singleton(DI_KEYS.scheduler, () => new DefaultScheduler());
  singleton(
    DI_KEYS.appLifecycleTracker,
    () => AppLifecycleTracker.fromAppState(AppState).tracker,
  );
  singleton(DI_KEYS.router, () => new Router());

  // AI: the fake provider needs no key or network.
  singleton<LLMProvider>(DI_KEYS.llmProvider, () => new FakeLLMProvider());
  singleton(DI_KEYS.memoryManager, () => new InMemoryMemoryManager());
}

/** Registers everything, starts lifecycle tracking and restores the session. */
export async function bootstrap(overrides?: AppOverrides): Promise<void> {
  registerDependencies(overrides);
  AppContainer.resolve<AppLifecycleTracker>(DI_KEYS.appLifecycleTracker);
  await AppContainer.resolve<JWTAuthProvider>(DI_KEYS.authProvider).restore();
}
