import "./globals.css";
import "@rainbow-me/rainbowkit/styles.css";
import { ReactNode } from "react";
import { Providers } from "./providers";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { FhevmStatus } from "@/components/FhevmStatus";

export const metadata = {
  title: "FoodTrack – 食材供应链溯源 FHEVM",
  description: "基于 FHEVM 的去中心化食材溯源系统",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🌿</text></svg>" />
      </head>
      <body>
        <Providers>
          <div className="min-h-screen">
            {/* Navbar */}
            <nav className="sticky top-0 z-50 backdrop-blur-xl bg-emerald-950/80 border-b border-emerald-500/20 shadow-lg shadow-emerald-500/5">
              <div className="max-w-7xl mx-auto px-6 py-4">
                <div className="flex items-center justify-between">
                  {/* Logo */}
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center text-2xl shadow-lg shadow-emerald-500/50">
                      🌿
                    </div>
                    <div>
                      <div className="text-2xl font-black bg-gradient-to-r from-emerald-300 to-green-400 bg-clip-text text-transparent">
                        FoodTrack
                      </div>
                      <div className="text-xs text-emerald-400/80 font-medium">食材供应链溯源 FHEVM</div>
                    </div>
                  </div>
                  
                  {/* Connect Button */}
                  <div className="flex items-center gap-4">
                    <FhevmStatus />
                    <ConnectButton 
                      chainStatus="icon"
                      accountStatus={{
                        smallScreen: "avatar",
                        largeScreen: "full"
                      }}
                      showBalance={{
                        smallScreen: false,
                        largeScreen: true
                      }}
                    />
                  </div>
                </div>
              </div>
            </nav>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-6 py-10">
              {children}
            </main>

            {/* Footer */}
            <footer className="mt-20 pb-10 text-center">
              <div className="inline-flex items-center gap-2 text-emerald-400/60 text-sm font-medium">
                <span className="text-lg">🔒</span>
                <span>Powered by FHEVM • © {new Date().getFullYear()} FoodTrack</span>
              </div>
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
