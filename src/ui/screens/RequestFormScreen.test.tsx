// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createLocalBackend } from '@/backend/local';
import { createMemoryPlatform } from '@/platform/memory';
import { App } from '../App';
import { AppStateProvider } from '../state/AppState';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  HTMLCanvasElement.prototype.getContext = (() => null) as never;
  window.scrollTo = () => {};
});

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('the absence form', () => {
  it('shows every problem under its own field, and clears each as it is fixed', async () => {
    const user = userEvent.setup();
    const platform = createMemoryPlatform();
    window.location.hash = '#/form';
    render(
      <AppStateProvider platform={platform} backend={createLocalBackend(platform)}>
        <App />
      </AppStateProvider>,
    );
    await user.click(await screen.findByRole('button', { name: 'Sign and submit' }));

    expect(screen.getByText('Enter your full name.')).toBeTruthy();
    expect(screen.getByText('Enter your department.')).toBeTruthy();
    expect(screen.getByText(/The reason must be/)).toBeTruthy();
    expect(screen.getByText(/things to fix above/)).toBeTruthy();
    expect(screen.getByLabelText(/^Full name/).getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(screen.getByLabelText(/^Full name/));

    await user.type(screen.getByLabelText(/^Full name/), 'Paolo Reyes');
    expect(screen.queryByText('Enter your full name.')).toBeNull();
    expect(screen.getByText('Enter your department.')).toBeTruthy();
  });
});
