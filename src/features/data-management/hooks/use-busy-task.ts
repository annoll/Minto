import { useRef, useState } from "react";

/**
 * Runs one slow task at a time, so a second tap can't start it again. `busy` is
 * the name of the running one.
 */
export function useBusyTask<Name extends string>() {
  const [busy, setBusy] = useState<Name | null>(null);
  const running = useRef(false);

  async function run(name: Name, task: () => Promise<void>) {
    if (running.current) return;

    running.current = true;
    setBusy(name);

    try {
      // Lets the spinner show before work that holds up the screen.
      await new Promise((resolve) => setTimeout(resolve, 0));
      await task();
    } finally {
      running.current = false;
      setBusy(null);
    }
  }

  return { busy, run };
}
