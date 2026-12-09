"use client";

import type { ReactNode } from "react";
import { WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
// Local copy of the adapter styles without its Google Fonts import (no third-party request).
import "./wallet-adapter.css";

// Phantom, Solflare, Backpack and others register via Wallet Standard,
// so no wallet list is needed. Jupiter lands the swap, so no RPC is needed either.
export default function WalletProviders({ children }: { children: ReactNode }) {
  return (
    <WalletProvider wallets={[]} autoConnect={false}>
      <WalletModalProvider>{children}</WalletModalProvider>
    </WalletProvider>
  );
}
