import { useConnect } from "wagmi";
import { injected } from "wagmi/connectors";

export function hasInjectedWallet(): boolean {
  return typeof window !== "undefined" && !!(window as { ethereum?: unknown }).ethereum;
}

export function useWalletConnect() {
  const { connect, isPending, error } = useConnect();

  function connectWallet() {
    if (!hasInjectedWallet()) return;
    connect({ connector: injected() });
  }

  const noProvider = !hasInjectedWallet();

  return { connectWallet, isPending, error, noProvider };
}
