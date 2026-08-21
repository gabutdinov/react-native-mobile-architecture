import { focusManager } from '@tanstack/react-query';
import { AppState, type AppStateStatus } from 'react-native';

type AppStateSource = {
  currentState: string | null | undefined;
  addEventListener(
    type: 'change',
    listener: (state: AppStateStatus) => void,
  ): { remove(): void };
};

export function connectQueryFocus(source: AppStateSource = AppState) {
  let focused = source.currentState === 'active';
  focusManager.setFocused(focused);

  const subscription = source.addEventListener('change', state => {
    const nextFocused = state === 'active';

    if (nextFocused !== focused) {
      focused = nextFocused;
      focusManager.setFocused(focused);
    }
  });

  return () => subscription.remove();
}
