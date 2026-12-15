import { useState } from 'react';

export function CrashTrigger() {
  const [shouldCrash, setShouldCrash] = useState(false);

  if (shouldCrash) {
    throw new Error('Simulated render crash triggered by user.');
  }

  return (
    <button type="button" className="danger-btn" onClick={() => setShouldCrash(true)}>
      Trigger Error Boundary
    </button>
  );
}
