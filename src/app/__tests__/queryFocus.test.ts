import { focusManager } from '@tanstack/react-query';
import type { AppStateStatus } from 'react-native';
import { connectQueryFocus } from '../queryFocus';
import { createAppQueryClient } from '../queryClient';

test('maps only real AppState focus transitions to TanStack Query', () => {
  let listener: ((state: AppStateStatus) => void) | undefined;
  const remove = jest.fn();
  const setFocused = jest.spyOn(focusManager, 'setFocused');
  const source = {
    currentState: 'background' as AppStateStatus,
    addEventListener(
      _type: 'change',
      nextListener: (state: AppStateStatus) => void,
    ) {
      listener = nextListener;
      return { remove };
    },
  };

  const disconnect = connectQueryFocus(source);
  listener?.('background');
  listener?.('inactive');
  listener?.('active');
  listener?.('active');

  expect(setFocused.mock.calls.map(([focused]) => focused)).toEqual([
    false,
    true,
  ]);

  disconnect();
  expect(remove).toHaveBeenCalledTimes(1);
  setFocused.mockRestore();
  focusManager.setFocused(undefined);
});

test('allows stale active queries to refetch on foreground focus', () => {
  expect(
    createAppQueryClient().getDefaultOptions().queries?.refetchOnWindowFocus,
  ).toBe(true);
});
