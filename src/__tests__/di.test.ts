import { FakeLLMProvider } from 'syzygy-ai-rn';
import type { FetchFunction, JWTAuthProvider } from 'syzygy-services-rn';

import { resolveBaseUrl } from '../config/server';
import { AppContainer, bootstrap, DI_KEYS, registerDependencies } from '../di/AppModule';

afterEach(() => AppContainer.resetRegistrations());

describe.each([true, false])('with isDebug %s', (isDebug) => {
  it.each(Object.values(DI_KEYS))('resolves %s', (key) => {
    registerDependencies({ isDebug });
    expect(AppContainer.resolve(key)).toBeDefined();
  });
});

it('uses the fake AI provider', () => {
  registerDependencies();
  expect(AppContainer.resolve(DI_KEYS.llmProvider)).toBeInstanceOf(FakeLLMProvider);
});

it('starts without configuration and sends nothing', async () => {
  const fetch = jest.fn() as unknown as FetchFunction;
  await bootstrap({ isDebug: false, fetch });
  expect(AppContainer.resolve(DI_KEYS.apiBaseUrl)).toBe('');
  expect(fetch).not.toHaveBeenCalled();
});

it.each([
  [' https://api.example.com/ ', false, 'https://api.example.com'],
  ['http://localhost:8080', true, 'http://localhost:8080'],
  ['http://127.0.0.1:8080/api', true, 'http://127.0.0.1:8080/api'],
  ['http://localhost:8080', false, ''],
  ['http://api.example.com', false, ''],
  ['http://api.example.com', true, ''],
  ['http://192.168.1.20:8080', true, ''],
  ['http://localhost.example.com', true, ''],
  ['http://127.0.0.1.example.com', true, ''],
  ['http://localhost@example.com', true, ''],
  ['http://localhost:80@example.com', true, ''],
  ['https://', false, ''],
  ['', true, ''],
])('resolves the base URL %p (debug %s)', (url, isDebug, expected) => {
  expect(resolveBaseUrl(url, isDebug)).toBe(expected);
});

it.each([
  ['http://localhost:8080', 0],
  ['https://api.example.com', 1],
])('refreshes the token over https only (%s)', async (development, requests) => {
  const fetch = jest.fn(async () => {
    throw new TypeError('Network request failed');
  });
  registerDependencies({
    isDebug: true,
    apiBaseUrls: { development, production: '' },
    fetch: fetch as unknown as FetchFunction,
  });
  const provider = AppContainer.resolve<JWTAuthProvider>(DI_KEYS.authProvider);
  provider.authenticate({ accessToken: 'access', refreshToken: 'refresh' });

  await expect(provider.refresh()).rejects.toThrow();

  expect(fetch).toHaveBeenCalledTimes(requests);
});
