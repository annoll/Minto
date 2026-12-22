import { useEffect, useState } from "react";
import { getWalletFlow } from "../services/wallet-service";

/** Income and expense totals for one wallet. Shows zero until they load. */
export function useWalletFlow(walletId: string) {
  const [flow, setFlow] = useState({ income: 0, expense: 0 });

  useEffect(() => {
    let active = true;

    getWalletFlow(walletId)
      .then((result) => {
        if (active) setFlow(result);
      })
      .catch(() => {
        // Keep showing zero; the totals are secondary information.
      });

    return () => {
      active = false;
    };
  }, [walletId]);

  return flow;
}
