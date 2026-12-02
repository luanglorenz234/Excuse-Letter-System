// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Backend } from '@/backend';
import { createLocalBackend } from '@/backend/local';
import { createMemoryPlatform } from '@/platform/memory';
import { AppStateProvider, useApp, type AppState } from './AppState';

// HR's letters on screen while the list is fetched again: what was fetched for
// one letter stays, and a list from before an action never replaces its result.

const APPROVED = 'req-2026-001';
const WAITING = 'req-2026-005';

afterEach(cleanup);

/** The local stand-in, whose answers to `load` can be held back: read at once, handed over on `release()`. */
function heldBackend(): { backend: Backend; hold(): void; release(): void } {
  const platform = createMemoryPlatform();
  const real = createLocalBackend(platform);
  let gate: Promise<void> | null = null;
  let open = () => {};
  const backend: Backend = {
    ...real,
    hrCall(call) {
      const answer = real.hrCall<never>(call);
      const held = gate;
      return (call.action === 'load' && held ? held.then(() => answer) : answer) as never;
    },
  };
  return {
    backend,
    hold() {
      gate = new Promise((resolve) => {
        open = resolve;
      });
    },
    release() {
      gate = null;
      open();
    },
  };
}

async function signedIn(backend: Backend): Promise<{ app(): AppState }> {
  await backend.signIn('chico@apg-letters.test', 'HrTest#2026');
  let current: AppState | null = null;
  function Probe() {
    current = useApp();
    return null;
  }
  render(
    <AppStateProvider platform={createMemoryPlatform()} backend={backend}>
      <Probe />
    </AppStateProvider>,
  );
  await waitFor(() => expect(current?.user).toBeTruthy());
  return { app: () => current as unknown as AppState };
}

describe("HR's letters while the list is fetched again", () => {
  it("keeps a letter's HR signature once it was fetched", async () => {
    const { backend } = heldBackend();
    const { app } = await signedIn(backend);
    expect(app().db.requests[APPROVED]?.review?.hrSignature).toBeFalsy();

    await act(() => app().act({ action: 'get', id: APPROVED }));
    const signature = app().db.requests[APPROVED]?.review?.hrSignature;
    expect(signature).toBeTruthy();

    await act(() => app().refresh());
    expect(app().db.requests[APPROVED]?.review?.hrSignature).toBe(signature);
  });

  it('does not put back a list fetched before an action', async () => {
    const { backend, hold, release } = heldBackend();
    const { app } = await signedIn(backend);
    expect(app().db.requests[WAITING]?.status).toBe('submitted');

    hold();
    let refreshed: Promise<void> = Promise.resolve();
    act(() => {
      refreshed = app().refresh();
    });
    await act(async () => {
      expect(await app().act({ action: 'decide', id: WAITING, decision: 'declined', remarks: 'Not this week.' })).toBe(true);
    });
    expect(app().db.requests[WAITING]?.status).toBe('declined');

    release();
    await act(() => refreshed);
    expect(app().db.requests[WAITING]?.status).toBe('declined');
  });
});
