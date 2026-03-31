import { motion } from "framer-motion";
import {
  Coins,
  TrendingUp,
  Zap,
  Users,
  Lock,
  ArrowUpRight,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import { Link } from "wouter";

export default function MUSE() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-black to-black/80">
      <div className="max-w-4xl mx-auto py-12 px-4">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
              <Coins className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">MUSE Token</h1>
              <p className="text-muted-foreground">Institutional utility token for the GLAM sector</p>
            </div>
          </div>
        </motion.div>

        {/* What is MUSE */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="mb-12 p-6 rounded-lg border border-border/50 bg-white/5 backdrop-blur"
        >
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            What is MUSE?
          </h2>
          <p className="text-muted-foreground leading-relaxed mb-4">
            MUSE is an ERC-20 cryptocurrency built on Polygon specifically for the cultural heritage sector. It serves as an institutional utility token that powers transactions, membership, and governance within the CryptoArtkive ecosystem.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Unlike generic cryptocurrencies, MUSE is designed with the needs of museums, galleries, archives, and libraries in mind—enabling them to monetize collections, manage fundraising campaigns, and build community around cultural heritage.
          </p>
        </motion.section>

        {/* Use Cases */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="mb-12"
        >
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            MUSE Use Cases
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                icon: ShoppingBag,
                title: "NFT Edition Purchases",
                desc: "Buy exclusive NFT editions directly from museums and cultural institutions.",
              },
              {
                icon: Lock,
                title: "Membership Access",
                desc: "Hold MUSE to unlock exclusive content, early access, and curator talks.",
              },
              {
                icon: TrendingUp,
                title: "Staking Rewards",
                desc: "Earn yield by staking MUSE tokens and supporting the ecosystem.",
              },
              {
                icon: Users,
                title: "Multi-Museum Network",
                desc: "Use MUSE across partner institutions, creating an inter-museum economy.",
              },
            ].map((use, i) => {
              const Icon = use.icon;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + i * 0.05, duration: 0.4 }}
                  className="p-4 rounded-lg border border-border/30 bg-white/5 hover:border-primary/30 hover:bg-white/10 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <Icon className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-medium text-foreground mb-1">{use.title}</h3>
                      <p className="text-sm text-muted-foreground">{use.desc}</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.section>

        {/* Tokenomics */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="mb-12 p-6 rounded-lg border border-border/50 bg-white/5 backdrop-blur"
        >
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <Coins className="w-5 h-5 text-primary" />
            Tokenomics
          </h2>
          <div className="grid gap-6 md:grid-cols-3 text-center">
            <div>
              <p className="text-sm text-muted-foreground mb-2">Total Supply</p>
              <p className="text-2xl font-bold text-primary">100M MUSE</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">Token Standard</p>
              <p className="text-2xl font-bold text-primary">ERC-20</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">Blockchain</p>
              <p className="text-2xl font-bold text-primary">Polygon</p>
            </div>
          </div>
          <div className="mt-6 pt-6 border-t border-border/30">
            <p className="text-sm text-muted-foreground mb-4">Token Distribution:</p>
            <div className="space-y-3">
              {[
                { label: "Public Sale", pct: 40 },
                { label: "Institution Reserve", pct: 30 },
                { label: "Community Rewards", pct: 20 },
                { label: "Team & Partners", pct: 10 },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{item.label}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 h-2 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-primary/50"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                    <span className="font-medium w-12 text-right">{item.pct}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* How to Buy */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="mb-12"
        >
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <ArrowUpRight className="w-5 h-5 text-primary" />
            How to Buy MUSE
          </h2>
          <div className="space-y-4">
            {[
              {
                num: 1,
                title: "Set Up a Wallet",
                desc: "Download MetaMask or another Web3 wallet and add Polygon network (free).",
              },
              {
                num: 2,
                title: "Get Polygon Network",
                desc: "Bridge MATIC from Ethereum or buy MATIC directly on Polygon via an exchange.",
              },
              {
                num: 3,
                title: "Swap for MUSE",
                desc: "Use QuickSwap or Uniswap to trade MATIC for MUSE tokens. Gas fees are <$0.01.",
              },
              {
                num: 4,
                title: "Use MUSE",
                desc: "Purchase NFT editions in CryptoArtkive, participate in governance, or hold for future utility.",
              },
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.55 + i * 0.05, duration: 0.4 }}
                className="flex gap-4 p-4 rounded-lg border border-border/30 hover:border-primary/30 bg-white/5 hover:bg-white/10 transition-all"
              >
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex-shrink-0">
                  <span className="font-semibold text-sm text-primary">{step.num}</span>
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-foreground mb-1">{step.title}</h3>
                  <p className="text-sm text-muted-foreground">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Call to Action */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.5 }}
          className="p-6 rounded-lg border border-primary/30 bg-primary/5 backdrop-blur mb-12"
        >
          <h2 className="text-lg font-semibold mb-3">Ready to Join the MUSE Ecosystem?</h2>
          <p className="text-muted-foreground mb-5">
            Start by exploring the NFT Store and purchasing your first edition with MUSE tokens.
          </p>
          <Link
            href="/store"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-black font-medium hover:bg-primary/90 transition-colors"
          >
            Browse NFT Store
            <ChevronRight className="w-4 h-4" />
          </Link>
        </motion.section>

        {/* Footer Links */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          className="flex items-center gap-6 text-sm text-muted-foreground border-t border-border/30 pt-6"
        >
          <a
            href="https://polygon.technology"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 hover:text-primary transition-colors"
          >
            <ExternalLink className="w-3 h-3" />
            Learn about Polygon
          </a>
          <span className="text-border">|</span>
          <a
            href="https://quickswap.exchange"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 hover:text-primary transition-colors"
          >
            <ExternalLink className="w-3 h-3" />
            QuickSwap DEX
          </a>
        </motion.div>
      </div>
    </div>
  );
}

const ShoppingBag = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <circle cx="9" cy="21" r="1" />
    <circle cx="20" cy="21" r="1" />
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
  </svg>
);
