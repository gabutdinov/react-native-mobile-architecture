import React from 'react';
import { render, screen } from '@testing-library/react-native';
import App from '../App';
import { queryClient } from '../src/app/dependencies';

test('renders the trips entry screen', async () => {
  const view = await render(<App />);

  expect(screen.getByText('Loading your trips…')).toBeOnTheScreen();

  await view.unmount();
  queryClient.clear();
});
