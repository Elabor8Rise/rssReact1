import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CrashTrigger } from './CrashTrigger';
import { ErrorBoundary } from './ErrorBoundary';

describe('ErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('catches render errors, logs them, and allows recovery', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();

    render(
      <ErrorBoundary>
        <CrashTrigger />
      </ErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: /trigger error boundary/iu }));

    expect(screen.getByRole('alert')).toHaveTextContent(/something went wrong/iu);
    expect(screen.getByText(/simulated render crash/iu)).toBeInTheDocument();
    expect(consoleSpy).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /reload dashboard/iu }));
    expect(screen.getByRole('button', { name: /trigger error boundary/iu })).toBeInTheDocument();
  });
});
