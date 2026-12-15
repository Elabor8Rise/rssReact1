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

    await user.click(screen.getByRole('button', { name: /trigger error boundary/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/something went wrong/i);
    expect(screen.getByText(/simulated render crash/i)).toBeInTheDocument();
    expect(consoleSpy).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /reload dashboard/i }));
    expect(screen.getByRole('button', { name: /trigger error boundary/i })).toBeInTheDocument();
  });
});
