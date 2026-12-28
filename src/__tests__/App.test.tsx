import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';

import App from '../../App';
import { displayName } from '../../app.json';
import { AppContainer } from '../di/AppModule';

afterEach(() => AppContainer.resetRegistrations());

it('launches to a start screen showing only the app name, sending nothing', async () => {
  const fetchSpy = jest.spyOn(globalThis, 'fetch');
  let app!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 100)));

  expect(app.root.findAllByType(Text).map((node) => node.props.children)).toEqual([displayName]);
  expect(app.root.findAll((node) => typeof node.props.onPress === 'function')).toHaveLength(0);
  expect(fetchSpy).not.toHaveBeenCalled();
  act(() => app.unmount());
});
