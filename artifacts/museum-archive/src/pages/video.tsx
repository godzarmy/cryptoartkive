import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import logoImage from "@assets/Crypto_ARTKIVELOGO3_1774808059158.png";
import heroBgImage from "@assets/Screenshot_2026-03-30_at_2.41.24_PM_1774896302263.png";

const SCENE_DURATIONS = [
  6000, // 0: Intro/Hero
  7000, // 1: The Problem
  7000, // 2: Market Opportunity
  7000, // 3: Immutable Provenance
  7000, // 4: Gasless Minting
  7000, // 5: Loan Management
  7000, // 6: Edition Fundraising
  7000, // 7: Live Platform
  5000, // 8: Closing
];

const TOTAL_SCENES = SCENE_DURATIONS.length;

export default function Video() {
  const [currentScene, setCurrentScene] = useState(0);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const playScene = (sceneIndex: number) => {
      timeout = setTimeout(() => {
        setCurrentScene((prev) => (prev + 1) % TOTAL_SCENES);
      }, SCENE_DURATIONS[sceneIndex]);
    };
    playScene(currentScene);
    return () => clearTimeout(timeout);
  }, [currentScene]);

  const bgStyle = {
    backgroundColor: '#0a0a0a',
    color: '#ffffff',
    overflow: 'hidden',
    position: 'relative' as const,
    width: '100%',
    height: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: '"Plus Jakarta Sans", sans-serif',
  };

  return (
    <div style={bgStyle}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;700&family=Playfair+Display:ital,wght@0,400;0,600;1,400&display=swap');
        .gold-text { color: #D4AF37; }
        .gold-border { border-color: #D4AF37; }
        .gold-bg { background-color: #D4AF37; }
        
        .grid-bg {
          background-size: 50px 50px;
          background-image: linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
                            linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
        }
      `}</style>

      <Link href="/">
        <button className="absolute top-6 left-6 z-30 flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white text-sm transition-all backdrop-blur-sm border border-white/10">
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
      </Link>

      <div className="absolute inset-0 grid-bg opacity-30 z-0" />
      <motion.div 
        className="absolute inset-0 bg-gradient-to-tr from-[#000000] via-[#111111] to-[#1a1813] z-0"
        animate={{ opacity: currentScene % 2 === 0 ? 0.8 : 0.6 }}
        transition={{ duration: 3 }}
      />
      
      <motion.div
        className="absolute inset-0 z-0 bg-cover bg-center opacity-10"
        style={{ backgroundImage: `url(${heroBgImage})` }}
        animate={{
          scale: [1, 1.08],
          opacity: currentScene === 0 ? 0.3 : 0.08
        }}
        transition={{ duration: 8, repeat: Infinity, repeatType: "reverse" }}
      />

      <motion.div
        className="absolute top-0 left-0 w-full h-[2px] gold-bg z-20 origin-left"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.5, ease: "circOut" }}
      />
      <motion.div
        className="absolute bottom-0 right-0 w-full h-[2px] gold-bg z-20 origin-right"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.5, ease: "circOut" }}
      />

      <AnimatePresence mode="wait">
        {currentScene === 0 && (
          <motion.div
            key="scene-0"
            className="relative z-10 flex flex-col items-center justify-center text-center w-full px-8"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -40, scale: 1.05 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.img 
              src={logoImage}
              alt="CryptoArtkive Logo"
              className="mb-6"
              style={{ width: '12vw', height: 'auto' }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8, ease: "easeOut" }}
            />
            <motion.h1 
              className="font-['Playfair_Display'] font-semibold mb-3 tracking-wide"
              style={{ fontSize: 'clamp(1.875rem, 5vw, 3.75rem)' }}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.8 }}
            >
              Blockchain Provenance<br/>for <span className="gold-text italic">Cultural Heritage</span>
            </motion.h1>
            <motion.p
              className="text-gray-400 mt-2"
              style={{ fontSize: 'clamp(0.875rem, 1.5vw, 1.25rem)' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8, duration: 0.6 }}
            >
              Securing the world's art, one block at a time.
            </motion.p>
          </motion.div>
        )}

        {currentScene === 1 && (
          <motion.div
            key="scene-1"
            className="relative z-10 flex flex-col items-center justify-center w-full text-center"
            style={{ maxWidth: '80vw', padding: '0 6vw' }}
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, x: -60 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.div
              className="tracking-[0.2em] uppercase text-red-400/80 mb-4"
              style={{ fontSize: '0.875rem' }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            >
              The Problem
            </motion.div>
            <motion.h2
              className="font-bold leading-tight font-['Playfair_Display'] mb-8"
              style={{ fontSize: 'clamp(2rem, 5vw, 3.5rem)' }}
              initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.7 }}
            >
              Provenance fraud costs the art market<br/><span className="gold-text italic">billions every year</span>
            </motion.h2>
            <div className="flex flex-row gap-6 mt-4 w-full justify-center">
              {[
                { stat: "40%", label: "of art transactions involve authenticity disputes" },
                { stat: "$6B+", label: "lost annually to forgery and misattribution" },
                { stat: "0%", label: "of museums use blockchain for provenance today" },
              ].map((item, idx) => (
                <motion.div
                  key={idx}
                  className="flex-1 bg-black/85 border border-white/10 rounded-xl p-5 text-center backdrop-blur-sm"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + idx * 0.15, duration: 0.5 }}
                >
                  <div className="gold-text font-bold mb-1" style={{ fontSize: 'clamp(1.5rem, 3vw, 2.5rem)' }}>{item.stat}</div>
                  <div className="text-gray-400" style={{ fontSize: 'clamp(0.7rem, 1vw, 0.875rem)' }}>{item.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {currentScene === 2 && (
          <motion.div
            key="scene-2"
            className="relative z-10 flex flex-col items-center justify-center w-full text-center"
            style={{ maxWidth: '80vw', padding: '0 6vw' }}
            initial={{ opacity: 0, x: 80 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.95, filter: 'blur(6px)' }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.div
              className="tracking-[0.2em] uppercase gold-text mb-4"
              style={{ fontSize: '0.875rem' }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            >
              The Opportunity
            </motion.div>
            <motion.h2
              className="font-bold leading-tight font-['Playfair_Display'] mb-10"
              style={{ fontSize: 'clamp(2rem, 5vw, 3.5rem)' }}
              initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.7 }}
            >
              95,000 museums. <span className="text-gray-400">Zero blockchain tools.</span>
            </motion.h2>
            <div className="flex flex-row gap-8 w-full justify-center">
              {[
                { value: "$68B", label: "Global art market (2024)" },
                { value: "95K+", label: "Museums worldwide" },
                { value: "GLAM", label: "Galleries, Libraries, Archives, Museums" },
              ].map((item, idx) => (
                <motion.div
                  key={idx}
                  className="flex-1 text-center"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + idx * 0.15, duration: 0.5 }}
                >
                  <div className="gold-text font-bold mb-2" style={{ fontSize: 'clamp(2rem, 4vw, 3rem)' }}>{item.value}</div>
                  <div className="text-gray-400" style={{ fontSize: 'clamp(0.75rem, 1vw, 0.9rem)' }}>{item.label}</div>
                  <motion.div
                    className="h-[2px] bg-[#D4AF37]/30 mt-4 mx-auto"
                    style={{ width: '60%' }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.8 + idx * 0.1, duration: 0.6 }}
                  />
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {currentScene === 3 && (
          <motion.div
            key="scene-3"
            className="relative z-10 flex flex-col items-start justify-center w-full"
            style={{ maxWidth: '85vw', paddingLeft: '6vw', paddingRight: '6vw' }}
            initial={{ opacity: 0, x: 80 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, scale: 1.05, filter: 'blur(8px)' }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.div 
              className="tracking-[0.2em] uppercase gold-text mb-3"
              style={{ fontSize: '0.875rem' }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            >
              01 — Immutable Provenance
            </motion.div>
            <motion.h2 
              className="font-bold mb-6 leading-tight font-['Playfair_Display']"
              style={{ fontSize: 'clamp(2rem, 5vw, 3.25rem)' }}
              initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }}
            >
              Permanent On-Chain <span className="text-gray-400">Records</span>
            </motion.h2>
            
            <div className="flex flex-col gap-4 mt-4 w-full max-w-2xl">
              {[
                { title: "SHA-256 Fingerprinting", desc: "Every artifact gets a unique cryptographic identity" },
                { title: "IPFS Storage", desc: "Decentralized, permanent media hosting" },
                { title: "Immutable Ledger", desc: "Tamper-proof chain of custody forever" }
              ].map((item, idx) => (
                <motion.div 
                  key={idx}
                  className="flex items-center gap-5 p-5 border border-white/10 rounded-lg bg-black/85 backdrop-blur-sm"
                  initial={{ opacity: 0, x: -25 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + (idx * 0.15), duration: 0.5 }}
                >
                  <div className="w-10 h-10 rounded-full border border-[#D4AF37] flex items-center justify-center text-[#D4AF37] text-sm flex-shrink-0">
                    0{idx + 1}
                  </div>
                  <div>
                    <h3 className="font-semibold" style={{ fontSize: 'clamp(0.95rem, 1.5vw, 1.2rem)' }}>{item.title}</h3>
                    <p className="text-gray-400 mt-0.5" style={{ fontSize: 'clamp(0.75rem, 1vw, 0.9rem)' }}>{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {currentScene === 4 && (
          <motion.div
            key="scene-4"
            className="relative z-10 flex flex-row items-center justify-between w-full"
            style={{ maxWidth: '85vw', paddingLeft: '6vw', paddingRight: '6vw' }}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <div style={{ width: '50%' }}>
              <motion.div 
                className="tracking-[0.2em] uppercase gold-text mb-3"
                style={{ fontSize: '0.875rem' }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
              >
                02 — Zero Friction
              </motion.div>
              <motion.h2 
                className="font-bold mb-4 leading-tight font-['Playfair_Display']"
                style={{ fontSize: 'clamp(2rem, 5vw, 3.25rem)' }}
                initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }}
              >
                Gasless <span className="gold-text">Minting</span>
              </motion.h2>
              <motion.p 
                className="text-gray-300 max-w-md leading-relaxed mb-6"
                style={{ fontSize: 'clamp(0.9rem, 1.3vw, 1.1rem)' }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
              >
                Museums mint ERC-721 tokens without managing wallets or paying gas fees. We handle the blockchain so they don't have to.
              </motion.p>
              <motion.div
                className="flex gap-3"
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
              >
                {["No Wallet Needed", "No Gas Fees", "One-Click Mint"].map((tag, i) => (
                  <span key={i} className="px-3 py-1.5 border border-[#D4AF37]/40 rounded-full text-[#D4AF37] bg-[#D4AF37]/5" style={{ fontSize: 'clamp(0.65rem, 0.9vw, 0.8rem)' }}>
                    {tag}
                  </span>
                ))}
              </motion.div>
            </div>
            
            <motion.div 
              className="flex justify-center"
              style={{ width: '45%', perspective: '1000px' }}
              initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4, duration: 0.8 }}
            >
              <div className="relative w-72 h-80 border border-[#D4AF37]/30 rounded-2xl bg-gradient-to-b from-black/80 to-black/20 backdrop-blur-md p-6 flex flex-col items-center justify-center shadow-2xl shadow-[#D4AF37]/10">
                <motion.div 
                  className="w-20 h-20 rounded-full border-2 border-[#D4AF37] border-dashed animate-[spin_10s_linear_infinite] mb-5 flex items-center justify-center"
                >
                  <div className="w-14 h-14 rounded-full bg-[#D4AF37]/20" />
                </motion.div>
                <div className="text-xl font-bold mb-1">ERC-721</div>
                <div className="text-sm text-gray-400 text-center">Institutional onboarding</div>
                
                <motion.div 
                  className="absolute bottom-5 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-[#D4AF37] text-black text-xs font-bold rounded-full whitespace-nowrap"
                  initial={{ y: 15, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1, type: "spring" }}
                >
                  SPONSORED
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {currentScene === 5 && (
          <motion.div
            key="scene-5"
            className="relative z-10 flex flex-col items-center justify-center w-full"
            style={{ maxWidth: '85vw', paddingLeft: '6vw', paddingRight: '6vw' }}
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.8, ease: "circOut" }}
          >
            <motion.div 
              className="tracking-[0.2em] uppercase gold-text mb-3 text-center"
              style={{ fontSize: '0.875rem' }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            >
              03 — Trust Protocol
            </motion.div>
            <motion.h2 
              className="font-bold mb-10 leading-tight text-center font-['Playfair_Display']"
              style={{ fontSize: 'clamp(2rem, 5vw, 3.25rem)' }}
              initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }}
            >
              On-Chain <span className="text-gray-400">Loan Management</span>
            </motion.h2>

            <div className="flex flex-row items-center justify-center gap-6 w-full">
              <motion.div 
                className="flex-1 bg-black/90 border border-white/10 p-6 rounded-xl backdrop-blur-md text-center"
                initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}
              >
                <div className="w-14 h-14 mx-auto mb-3 bg-white/5 rounded-full flex items-center justify-center text-xl font-['Playfair_Display'] italic">L</div>
                <h3 className="font-bold mb-1" style={{ fontSize: 'clamp(0.95rem, 1.3vw, 1.15rem)' }}>Lending Museum</h3>
                <p className="text-gray-400" style={{ fontSize: 'clamp(0.7rem, 0.9vw, 0.8rem)' }}>Initiates on-chain agreement</p>
              </motion.div>

              <motion.div 
                className="flex-none text-[#D4AF37]"
                initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.8, type: "spring" }}
              >
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </motion.div>

              <motion.div 
                className="flex-1 bg-black/90 border border-[#D4AF37]/40 p-6 rounded-xl backdrop-blur-md text-center relative overflow-hidden"
                initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }}
              >
                <motion.div 
                  className="absolute top-0 left-0 w-full h-1 bg-[#D4AF37]"
                  initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1, duration: 0.8 }}
                />
                <div className="w-14 h-14 mx-auto mb-3 bg-[#D4AF37]/10 rounded-full flex items-center justify-center text-xl font-['Playfair_Display'] italic gold-text">B</div>
                <h3 className="font-bold mb-1" style={{ fontSize: 'clamp(0.95rem, 1.3vw, 1.15rem)' }}>Borrowing Gallery</h3>
                <p className="text-gray-400" style={{ fontSize: 'clamp(0.7rem, 0.9vw, 0.8rem)' }}>Accepts custody on-chain</p>
              </motion.div>
            </div>
            
            <motion.p
              className="mt-8 text-center text-gray-400"
              style={{ fontSize: 'clamp(0.8rem, 1.1vw, 1rem)' }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}
            >
              Verifiable custody transfers with permanent tracking on Polygon.
            </motion.p>
          </motion.div>
        )}

        {currentScene === 6 && (
          <motion.div
            key="scene-6"
            className="relative z-10 flex flex-row items-center justify-between w-full"
            style={{ maxWidth: '85vw', paddingLeft: '6vw', paddingRight: '6vw' }}
            initial={{ opacity: 0, x: -80 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 80 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <div style={{ width: '48%', order: 2, perspective: '1000px' }}>
               <motion.div 
                 className="relative z-10 w-64 h-80 bg-black border border-[#D4AF37]/50 rounded-lg p-5 shadow-[0_0_40px_rgba(212,175,55,0.12)] mx-auto"
                 initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5, type: "spring" }}
               >
                 <div className="w-full h-36 bg-white/5 rounded mb-4 overflow-hidden relative">
                    <img src={heroBgImage} className="w-full h-full object-cover opacity-60" alt="Art" />
                 </div>
                 <div className="font-bold mb-1" style={{ fontSize: 'clamp(0.9rem, 1.2vw, 1.05rem)' }}>Renaissance Edition</div>
                 <div className="text-[#D4AF37] mb-4" style={{ fontSize: 'clamp(0.7rem, 0.9vw, 0.85rem)' }}>1 of 500 Available</div>
                 <div className="flex gap-2">
                    <div className="flex-1 bg-white text-black py-1.5 rounded text-center text-xs font-bold">Fiat (Stripe)</div>
                    <div className="flex-1 bg-[#8247E5] text-white py-1.5 rounded text-center text-xs font-bold">MATIC</div>
                 </div>
               </motion.div>
            </div>

            <div style={{ width: '48%', order: 1 }}>
              <motion.div 
                className="tracking-[0.2em] uppercase gold-text mb-3"
                style={{ fontSize: '0.875rem' }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
              >
                04 — Revenue Engine
              </motion.div>
              <motion.h2 
                className="font-bold mb-4 leading-tight font-['Playfair_Display']"
                style={{ fontSize: 'clamp(2rem, 5vw, 3.25rem)' }}
                initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }}
              >
                Edition <span className="gold-text italic">Fundraising</span>
              </motion.h2>
              <motion.p 
                className="text-gray-300 max-w-md leading-relaxed"
                style={{ fontSize: 'clamp(0.9rem, 1.3vw, 1.1rem)' }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
              >
                Museums launch limited NFT editions to fund conservation. Supporters pay with credit card or crypto. New revenue, new audiences.
              </motion.p>
            </div>
          </motion.div>
        )}

        {currentScene === 7 && (
          <motion.div
            key="scene-7"
            className="relative z-10 flex flex-col items-center justify-center w-full h-full"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.08, filter: 'blur(8px)' }}
            transition={{ duration: 0.8, ease: "circOut" }}
          >
            <motion.div 
              className="absolute inset-0 bg-[#8247E5]/10 z-0"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
            />
            
            <div className="relative z-10 text-center" style={{ maxWidth: '80vw' }}>
              <motion.div 
                className="inline-flex items-center gap-3 px-4 py-2 bg-[#8247E5]/20 border border-[#8247E5]/50 rounded-full mb-6"
                initial={{ opacity: 0, y: -15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              >
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="font-bold tracking-widest text-[#8247E5]" style={{ fontSize: '0.875rem' }}>LIVE ON POLYGON AMOY</span>
              </motion.div>
              
              <motion.h2 
                className="font-bold mb-8 font-['Playfair_Display']"
                style={{ fontSize: 'clamp(2.25rem, 6vw, 4rem)' }}
                initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.7 }}
              >
                Infrastructure <span className="text-gray-400">Deployed</span>
              </motion.h2>

              <motion.div 
                className="font-mono p-5 bg-black/85 border border-white/20 rounded-xl break-all shadow-2xl backdrop-blur-xl text-left inline-block"
                style={{ fontSize: 'clamp(0.8rem, 1.3vw, 1.1rem)' }}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, type: "spring" }}
              >
                <span className="text-gray-500 mr-3">Contract</span>
                <span className="text-[#D4AF37]">0x5F03fF6625e805774cAa2991d4ecE13A9fD72b56</span>
              </motion.div>
            </div>
          </motion.div>
        )}

        {currentScene === 8 && (
          <motion.div
            key="scene-8"
            className="relative z-10 flex flex-col items-center justify-center text-center w-full"
            style={{ paddingLeft: '3vw', paddingRight: '3vw' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, filter: 'blur(8px)' }}
            transition={{ duration: 1 }}
          >
            <motion.img 
              src={logoImage}
              alt="CryptoArtkive Logo"
              className="mb-6"
              style={{ width: '14vw', height: 'auto' }}
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.8, ease: "easeOut" }}
            />
            <motion.h1 
              className="text-gray-400 tracking-[0.1em] font-light"
              style={{ fontSize: 'clamp(1.25rem, 3vw, 2rem)' }}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
            >
              Blockchain Provenance<br/>for <span className="gold-text font-['Playfair_Display'] italic">Cultural Heritage</span>
            </motion.h1>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
