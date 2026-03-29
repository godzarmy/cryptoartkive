import { useLocation } from "wouter";
import { ArrowRight, Shield, Zap, Lock } from "lucide-react";
import { motion } from "framer-motion";
import bgImage from "@assets/image_1774808725057.png";

export default function Landing() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-slate-900 to-black text-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-black/50 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-amber-300 bg-clip-text text-transparent">
            Crypto-Artkive
          </div>
          <button
            onClick={() => setLocation("/collection")}
            className="px-6 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 transition-all"
          >
            Enter App
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="min-h-screen flex items-center justify-center pt-20 px-6 relative overflow-hidden">
        {/* Background Image with 50% Opacity */}
        <div
          className="absolute inset-0 opacity-50 pointer-events-none"
          style={{
            backgroundImage: `url(${bgImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="max-w-4xl mx-auto text-center space-y-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="space-y-4"
          >
            <h1 className="text-6xl md:text-7xl font-bold leading-tight">
              <span className="text-white">Blockchain for</span>
              <br />
              <span className="bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-300 bg-clip-text text-transparent">
                Art Preservation
              </span>
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-xl md:text-2xl text-slate-300 max-w-2xl mx-auto leading-relaxed"
          >
            Crypto-Artkive is a platform for museums to register, manage, and fundraise for artwork using blockchain technology. It provides an immutable, cryptographically verifiable record from registration through NFT minting.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <button
              onClick={() => setLocation("/collection")}
              className="group inline-flex items-center gap-3 px-8 py-4 rounded-lg bg-gradient-to-r from-amber-500 to-amber-400 text-black font-semibold text-lg hover:shadow-2xl hover:shadow-amber-500/50 transition-all"
            >
              Get Started
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </motion.div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-6xl mx-auto px-6 py-20 grid grid-cols-1 md:grid-cols-3 gap-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="bg-slate-900/50 border border-slate-800 rounded-2xl p-8 hover:border-amber-500/30 transition-all group"
        >
          <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center mb-4 group-hover:bg-amber-500/20 transition-all">
            <Lock className="w-6 h-6 text-amber-400" />
          </div>
          <h3 className="text-xl font-semibold mb-3">Immutable Records</h3>
          <p className="text-slate-400">Cryptographically verifiable provenance tracking with blockchain-backed authenticity</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          viewport={{ once: true }}
          className="bg-slate-900/50 border border-slate-800 rounded-2xl p-8 hover:border-amber-500/30 transition-all group"
        >
          <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center mb-4 group-hover:bg-amber-500/20 transition-all">
            <Zap className="w-6 h-6 text-amber-400" />
          </div>
          <h3 className="text-xl font-semibold mb-3">Gasless Minting</h3>
          <p className="text-slate-400">Register and mint artworks without gas fees using meta-transactions</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          viewport={{ once: true }}
          className="bg-slate-900/50 border border-slate-800 rounded-2xl p-8 hover:border-amber-500/30 transition-all group"
        >
          <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center mb-4 group-hover:bg-amber-500/20 transition-all">
            <Shield className="w-6 h-6 text-amber-400" />
          </div>
          <h3 className="text-xl font-semibold mb-3">Museum Fundraising</h3>
          <p className="text-slate-400">Create and manage NFT campaigns to raise funds for collections and operations</p>
        </motion.div>
      </div>

      {/* Footer */}
      <div className="border-t border-slate-800 py-12 px-6 text-center text-slate-400">
        <p>Museum Archive • Blockchain Provenance & Loan Management</p>
      </div>
    </div>
  );
}
