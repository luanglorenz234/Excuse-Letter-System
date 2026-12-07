// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createLocalBackend } from '@/backend/local';
import { seedDb } from '@/core/seed';
import { createMemoryPlatform } from '@/platform/memory';
import { App } from '../App';
import { AppStateProvider } from '../state/AppState';
import { nextWaiting } from './ReviewScreen';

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

describe('nextWaiting', () => {
  const requests = seedDb().requests;
  const waiting = Object.values(requests)
    .filter((r) => r.status === 'submitted')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  it("goes to the newest waiting letter that isn't this one, as the queue lists them", () => {
    expect(waiting.length).toBeGreaterThan(1);
    expect(nextWaiting(requests, waiting[0]!.id)?.id).toBe(waiting[1]!.id);
    expect(nextWaiting(requests, 'not-a-letter')?.id).toBe(waiting[0]!.id);
  });

  it('is null when nothing else is waiting', () => {
    const only = { [waiting[0]!.id]: waiting[0]! };
    expect(nextWaiting(only, waiting[0]!.id)).toBeNull();
  });
});

describe('deciding on a letter', () => {
  async function asOfficerOn(id: string) {
    const platform = createMemoryPlatform();
    const backend = createLocalBackend(platform);
    await backend.signIn('chico@apg-letters.test', 'HrTest#2026');
    window.location.hash = `#/review/${id}`;
    render(
      <AppStateProvider platform={platform} backend={backend}>
        <App />
      </AppStateProvider>,
    );
  }

  it('asks before declining, then opens the next waiting letter', async () => {
    const user = userEvent.setup();
    const requests = seedDb().requests;
    const first = nextWaiting(requests, '')!;
    const second = nextWaiting(requests, first.id)!;
    await asOfficerOn(first.id);

    await user.type(await screen.findByLabelText('Remarks'), 'Not this week, sorry.');
    await user.click(screen.getByRole('button', { name: 'Decline' }));
    expect(await screen.findByText('Decline this letter?')).toBeTruthy();
    // Nothing is decided until it is confirmed.
    expect(window.location.hash).toBe(`#/review/${first.id}`);

    await user.click(screen.getByRole('button', { name: 'Yes, decline' }));
    expect(await screen.findByText('Request declined.')).toBeTruthy();
    expect(window.location.hash).toBe(`#/review/${second.id}`);
    // The next letter starts clean: no remarks, no question carried over.
    expect(await screen.findByText(second.snapshot.name, { selector: 'h1' })).toBeTruthy();
    expect(((await screen.findByLabelText('Remarks')) as HTMLTextAreaElement).value).toBe('');
    expect(screen.queryByText('Decline this letter?')).toBeNull();
  }, 20_000);
});
