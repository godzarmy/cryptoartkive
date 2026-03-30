import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const LOGO_URL = `${BASE}/assets/logo.png`;
const HERO_BG_URL = `${BASE}/assets/hero-bg.png`;

const SCENE_DURATIONS = [
  8000, // 0: Intro/Hero
  12000, // 1: Immutable Provenance
  12000, // 2: Gasless Minting
  12000, // 3: Loan Management
  12000, // 4: Edition Fundraising
  12000, // 5: Live Platform
  8000, // 6: Closing
];

const TOTAL_SCENES = SCENE_DURATIONS.length;

export default function CryptoArtkiveVideo() {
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

      {/* Persistent Background Layer */}
      <div className="absolute inset-0 grid-bg opacity-30 z-0" />
      <motion.div 
        className="absolute inset-0 bg-gradient-to-tr from-[#000000] via-[#111111] to-[#1a1813] z-0"
        animate={{
            opacity: currentScene % 2 === 0 ? 0.8 : 0.6
        }}
        transition={{ duration: 4 }}
      />
      
      {/* Background Image / Texture Layer */}
      <motion.div
        className="absolute inset-0 z-0 bg-cover bg-center opacity-10"
        style={{ backgroundImage: `url(${HERO_BG_URL})` }}
        animate={{
          scale: [1, 1.1],
          opacity: currentScene === 0 ? 0.3 : 0.1
        }}
        transition={{ duration: 10, repeat: Infinity, repeatType: "reverse" }}
      />

      {/* Persistent Gold Accent Lines */}
      <motion.div
        className="absolute top-0 left-0 w-full h-[2px] gold-bg z-20 origin-left"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 2, ease: "circOut" }}
      />
      <motion.div
        className="absolute bottom-0 right-0 w-full h-[2px] gold-bg z-20 origin-right"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 2, ease: "circOut" }}
      />

      <AnimatePresence mode="wait">
        {/* SCENE 0: Intro */}
        {currentScene === 0 && (
          <motion.div
            key="scene-0"
            className="relative z-10 flex flex-col items-center justify-center text-center w-full px-8"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 1.05 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.img 
              src={LOGO_URL}
              alt="CryptoArtkive Logo"
              className="mb-8"
              style={{ width: '12vw', height: 'auto' }}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 1, ease: "easeOut" }}
            />
            <motion.h1 
              className="font-['Playfair_Display'] font-semibold mb-4 tracking-wide"
              style={{ fontSize: 'clamp(1.875rem, 5vw, 3.75rem)' }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 1 }}
            >
              Blockchain Provenance<br/>for <span className="gold-text italic">Cultural Heritage</span>
            </motion.h1>
          </motion.div>
        )}

        {/* SCENE 1: Immutable Provenance */}
        {currentScene === 1 && (
          <motion.div
            key="scene-1"
            className="relative z-10 flex flex-col items-start justify-center w-full"
            style={{ maxWidth: '85vw', paddingLeft: '6vw', paddingRight: '6vw' }}
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.div 
              className="tracking-[0.2em] uppercase gold-text mb-4"
              style={{ fontSize: '0.875rem' }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
            >
              01 — Immutable Provenance
            </motion.div>
            <motion.h2 
              className="font-bold mb-8 leading-tight font-['Playfair_Display']"
              style={{ fontSize: 'clamp(2.25rem, 6vw, 3.75rem)' }}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.8 }}
            >
              Permanent On-Chain <br/><span className="text-gray-400">Records</span>
            </motion.h2>
            
            <div className="flex flex-col gap-6 mt-8 w-full max-w-2xl">
              {[
                { title: "SHA-256 Fingerprinting", desc: "Cryptographic hashing of physical assets" },
                { title: "IPFS Storage", desc: "Decentralized, indestructible media hosting" },
                { title: "Immutable Ledger", desc: "Tamper-proof historical records" }
              ].map((item, idx) => (
                <motion.div 
                  key={idx}
                  className="flex items-center gap-6 p-6 border border-white/10 rounded-lg bg-black/40 backdrop-blur-sm"
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1 + (idx * 0.2), duration: 0.6 }}
                >
                  <div className="w-12 h-12 rounded-full border border-[#D4AF37] flex items-center justify-center text-[#D4AF37]">
                    0{idx + 1}
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold">{item.title}</h3>
                    <p className="text-gray-400 mt-1">{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* SCENE 2: Gasless Minting */}
        {currentScene === 2 && (
          <motion.div
            key="scene-2"
            className="relative z-10 flex flex-row items-center justify-between w-full"
            style={{ maxWidth: '85vw', paddingLeft: '6vw', paddingRight: '6vw' }}
            initial={{ opacity: 0, y: 50, rotateX: -20 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, y: -50, rotateX: 20 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          >
            <div style={{ width: '48%' }}>
              <motion.div 
                className="tracking-[0.2em] uppercase gold-text mb-4"
                style={{ fontSize: '0.875rem' }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
              >
                02 — Institutional Access
              </motion.div>
              <motion.h2 
                className="font-bold mb-6 leading-tight font-['Playfair_Display']"
                style={{ fontSize: 'clamp(2.25rem, 6vw, 3.75rem)' }}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8 }}
              >
                Gasless <span className="gold-text">Minting</span>
              </motion.h2>
              <motion.p 
                className="text-xl text-gray-300 mb-8 max-w-md leading-relaxed"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
              >
                Museums mint ERC-721 tokens seamlessly. No crypto wallets to manage. No gas fees to pay. Enterprise-grade abstraction.
              </motion.p>
            </div>
            
            <motion.div 
              className="flex justify-center"
              style={{ width: '48%', perspective: '1000px' }}
              initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.8, duration: 1 }}
            >
              <div className="relative w-80 h-96 border border-[#D4AF37]/30 rounded-2xl bg-gradient-to-b from-black/80 to-black/20 backdrop-blur-md p-8 flex flex-col items-center justify-center transform rotate-y-[-15deg] shadow-2xl shadow-[#D4AF37]/10">
                <motion.div 
                  className="w-24 h-24 rounded-full border-2 border-[#D4AF37] border-dashed animate-[spin_10s_linear_infinite] mb-6 flex items-center justify-center"
                >
                  <div className="w-16 h-16 rounded-full bg-[#D4AF37]/20" />
                </motion.div>
                <div className="text-2xl font-bold mb-2">ERC-721 Token</div>
                <div className="text-sm text-gray-400 text-center">Seamless institutional onboarding</div>
                
                <motion.div 
                  className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 bg-[#D4AF37] text-black text-xs font-bold rounded-full whitespace-nowrap"
                  initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1.5, type: "spring" }}
                >
                  TRANSACTION SPONSORED
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* SCENE 3: Loan Management */}
        {currentScene === 3 && (
          <motion.div
            key="scene-3"
            className="relative z-10 flex flex-col items-center justify-center w-full"
            style={{ maxWidth: '85vw', paddingLeft: '6vw', paddingRight: '6vw' }}
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 1, ease: "circOut" }}
          >
            <motion.div 
              className="tracking-[0.2em] uppercase gold-text mb-4 text-center"
              style={{ fontSize: '0.875rem' }}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            >
              03 — Inter-Institutional Protocol
            </motion.div>
            <motion.h2 
              className="font-bold mb-16 leading-tight text-center font-['Playfair_Display']"
              style={{ fontSize: 'clamp(2.25rem, 6vw, 3.75rem)' }}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8 }}
            >
              Smart Contract <br/><span className="text-gray-400">Loan Management</span>
            </motion.h2>

            <div className="flex flex-row items-center justify-center gap-8 w-full">
              {/* Institution A */}
              <motion.div 
                className="flex-1 bg-black/60 border border-white/10 p-8 rounded-xl backdrop-blur-md text-center"
                initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 }}
              >
                <div className="w-16 h-16 mx-auto mb-4 bg-white/5 rounded-full flex items-center justify-center text-2xl font-['Playfair_Display'] italic">L</div>
                <h3 className="text-xl font-bold mb-2">Lending Museum</h3>
                <p className="text-sm text-gray-400">Initiates on-chain loan agreement</p>
              </motion.div>

              {/* Arrow */}
              <motion.div 
                className="flex-none text-[#D4AF37]"
                initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.2, type: "spring" }}
              >
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </motion.div>

              {/* Institution B */}
              <motion.div 
                className="flex-1 bg-black/60 border border-[#D4AF37]/40 p-8 rounded-xl backdrop-blur-md text-center relative overflow-hidden"
                initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.0 }}
              >
                <motion.div 
                  className="absolute top-0 left-0 w-full h-1 bg-[#D4AF37]"
                  initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.5, duration: 1 }}
                />
                <div className="w-16 h-16 mx-auto mb-4 bg-[#D4AF37]/10 rounded-full flex items-center justify-center text-2xl font-['Playfair_Display'] italic gold-text">B</div>
                <h3 className="text-xl font-bold mb-2">Borrowing Gallery</h3>
                <p className="text-sm text-gray-400">Accepts conditions & custody</p>
              </motion.div>
            </div>
            
            <motion.p
              className="mt-12 text-center text-gray-400 max-w-2xl text-lg"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}
            >
              Cryptographically verified custody transfers with permanent historical tracking on Polygon.
            </motion.p>
          </motion.div>
        )}

        {/* SCENE 4: Edition Fundraising */}
        {currentScene === 4 && (
          <motion.div
            key="scene-4"
            className="relative z-10 flex flex-row items-center justify-between w-full"
            style={{ maxWidth: '85vw', paddingLeft: '6vw', paddingRight: '6vw' }}
            initial={{ opacity: 0, x: -100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            transition={{ duration: 1, ease: "easeOut" }}
          >
            <div style={{ width: '48%', order: 2, marginTop: 0, perspective: '1000px' }}>
               <motion.div 
                 className="relative z-10 w-72 h-96 bg-black border border-[#D4AF37]/50 rounded-lg p-6 shadow-[0_0_50px_rgba(212,175,55,0.15)] mx-auto transform rotate-y-[10deg]"
                 initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.8, type: "spring" }}
               >
                 <div className="w-full h-48 bg-white/5 rounded mb-6 overflow-hidden relative">
                    <img src={HERO_BG_URL} className="w-full h-full object-cover opacity-60" alt="Art" />
                 </div>
                 <div className="text-lg font-bold mb-1">Renaissance Edition</div>
                 <div className="text-sm text-[#D4AF37] mb-6">1 of 500 Available</div>
                 <div className="flex gap-2">
                    <div className="flex-1 bg-white text-black py-2 rounded text-center text-xs font-bold">Pay with Fiat</div>
                    <div className="flex-1 bg-[#8247E5] text-white py-2 rounded text-center text-xs font-bold">Pay with MATIC</div>
                 </div>
               </motion.div>
            </div>

            <div style={{ width: '48%', order: 1 }}>
              <motion.div 
                className="tracking-[0.2em] uppercase gold-text mb-4"
                style={{ fontSize: '0.875rem' }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
              >
                04 — Museum Revenue
              </motion.div>
              <motion.h2 
                className="font-bold mb-6 leading-tight font-['Playfair_Display']"
                style={{ fontSize: 'clamp(2.25rem, 6vw, 3.75rem)' }}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8 }}
              >
                Edition <br/><span className="gold-text italic">Fundraising</span>
              </motion.h2>
              <motion.p 
                className="text-xl text-gray-300 mb-8 max-w-md leading-relaxed"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
              >
                Launch limited edition NFT campaigns to fund conservation. Supporters can purchase using fiat via Stripe or crypto.
              </motion.p>
            </div>
          </motion.div>
        )}

        {/* SCENE 5: Live Platform */}
        {currentScene === 5 && (
          <motion.div
            key="scene-5"
            className="relative z-10 flex flex-col items-center justify-center w-full h-full"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
            transition={{ duration: 1.2, ease: "circOut" }}
          >
            <motion.div 
              className="absolute inset-0 bg-[#8247E5]/10 z-0"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
            />
            
            <div className="relative z-10 text-center" style={{ maxWidth: '80vw' }}>
              <motion.div 
                className="inline-flex items-center gap-3 px-4 py-2 bg-[#8247E5]/20 border border-[#8247E5]/50 rounded-full mb-8"
                initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
              >
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="font-bold tracking-widest text-[#8247E5]" style={{ fontSize: '0.875rem' }}>LIVE ON POLYGON AMOY</span>
              </motion.div>
              
              <motion.h2 
                className="font-bold mb-12 font-['Playfair_Display']"
                style={{ fontSize: 'clamp(2.5rem, 7vw, 4.375rem)' }}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.8 }}
              >
                Infrastructure <br/><span className="text-gray-400">Deployed</span>
              </motion.h2>

              <motion.div 
                className="font-mono p-6 bg-black/80 border border-white/20 rounded-xl break-all shadow-2xl backdrop-blur-xl text-left inline-block"
                style={{ fontSize: 'clamp(0.875rem, 1.5vw, 1.25rem)' }}
                initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, type: "spring" }}
              >
                <span className="text-gray-500 mr-4">Contract</span>
                <span className="text-[#D4AF37]">0x5F03fF6625e805774cAa2991d4ecE13A9fD72b56</span>
              </motion.div>
            </div>
          </motion.div>
        )}

        {/* SCENE 6: Closing */}
        {currentScene === 6 && (
          <motion.div
            key="scene-6"
            className="relative z-10 flex flex-col items-center justify-center text-center w-full"
            style={{ paddingLeft: '3vw', paddingRight: '3vw' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, filter: 'blur(10px)' }}
            transition={{ duration: 1.5 }}
          >
            <motion.img 
              src={LOGO_URL}
              alt="CryptoArtkive Logo"
              className="mb-8"
              style={{ width: '15vw', height: 'auto' }}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.4, duration: 1.2, ease: "easeOut" }}
            />
            <motion.h1 
              className="text-gray-400 tracking-[0.1em] font-light"
              style={{ fontSize: 'clamp(1.5rem, 4vw, 2.25rem)' }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1, duration: 1 }}
            >
              Blockchain Provenance<br/>for <span className="gold-text font-['Playfair_Display'] italic">Cultural Heritage</span>
            </motion.h1>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
