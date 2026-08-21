import React from 'react';
import { Text } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { useDebouncedSearch } from '../useDebouncedSearch';

test('publishes only the latest search value after the delay', async () => {
  jest.useFakeTimers();
  const view = await render(<SearchValue value="" />);

  await view.rerender(<SearchValue value="b" />);
  await view.rerender(<SearchValue value="ber" />);
  await view.rerender(<SearchValue value="berlin" />);

  await act(async () => jest.advanceTimersByTime(349));
  expect(screen.getByTestId('debounced-search')).toHaveTextContent('Search:');

  await act(async () => jest.advanceTimersByTime(1));
  expect(screen.getByTestId('debounced-search')).toHaveTextContent(
    'Search: berlin',
  );

  await view.unmount();
  jest.useRealTimers();
});

function SearchValue({ value }: { value: string }) {
  const debouncedValue = useDebouncedSearch(value);
  return <Text testID="debounced-search">Search: {debouncedValue}</Text>;
}
