import { motion } from "framer-motion";
import { Scale, ShieldAlert } from "lucide-react";
import { Link } from "wouter";

const EFFECTIVE_DATE = "March 31, 2026";
const OWNER = "Erie Art Company and Brad Ford";
const PRODUCT = "CryptoArtkive";
const CONTACT = "Erie Art Company / Brad Ford";

const sections = [
  {
    title: "1. Ownership and Intellectual Property",
    body: `The ${PRODUCT} platform, including all software, source code, design, user interface, visual elements, concepts, documentation, and the MUSE token ecosystem, is the exclusive proprietary property of ${OWNER} ("we," "us," or "our"). All rights are reserved under applicable copyright, trademark, trade secret, and other intellectual property laws.

The name "${PRODUCT}", the MUSE token concept, and the blockchain provenance system for the GLAM sector (Galleries, Libraries, Archives, Museums) are the exclusive intellectual property of ${OWNER}. No use of these names, logos, or other proprietary materials is permitted without our prior written consent.`,
  },
  {
    title: "2. Acceptance of Terms",
    body: `By accessing or using the ${PRODUCT} platform (the "Service"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, you must immediately cease all use of the Service.

These Terms constitute a legally binding agreement between you and ${OWNER}. We reserve the right to update or modify these Terms at any time without prior notice. Your continued use of the Service following any changes constitutes acceptance of those changes.`,
  },
  {
    title: "3. Permitted Use",
    body: `Subject to these Terms, you are granted a limited, non-exclusive, non-transferable, revocable license to access and use the Service solely for its intended purpose — viewing, researching, and interacting with publicly available artifact provenance records, participating in authorized NFT edition purchases, and, if authorized, managing institutional artifact records as a curator.

This license is granted solely for your personal or institutional use and does not include any right to sublicense, sell, resell, transfer, assign, or otherwise exploit the Service or its content for any commercial purpose.`,
  },
  {
    title: "4. Prohibited Use",
    body: `You may not use the Service to:

- Copy, reproduce, scrape, harvest, or extract any data, code, or content from the platform
- Reverse engineer, decompile, disassemble, or attempt to derive the source code of the Service
- Create derivative works based on the Service or its content
- Use automated tools, bots, or scripts to access or interact with the Service
- Interfere with or disrupt the integrity or performance of the Service or its infrastructure
- Attempt to gain unauthorized access to any portion or feature of the Service
- Use the Service for any unlawful purpose or in violation of any applicable law or regulation
- Impersonate another person or entity or falsely represent your affiliation with any person or entity
- Upload or transmit any malicious code, viruses, or any other harmful components`,
  },
  {
    title: "5. Blockchain Transactions and Digital Assets",
    body: `Transactions executed on the Polygon blockchain are irreversible. ${OWNER} bears no responsibility for lost funds, misdirected transactions, or errors resulting from incorrect wallet addresses or user error.

NFT edition purchases are final. Refunds are at the sole discretion of ${OWNER} and the relevant institutional curator. Cryptocurrency values are inherently volatile; ${OWNER} makes no representations or warranties regarding the value of MUSE tokens, MATIC, or any digital asset.

You are solely responsible for the security of your wallet, private keys, and any digital assets you hold. ${OWNER} will never ask for your private keys or seed phrases.`,
  },
  {
    title: "6. Curator Accounts and API Keys",
    body: `Curator API keys are confidential credentials issued solely to authorized institutional representatives. You must not share, disclose, or transfer your curator credentials to any unauthorized party. You are responsible for all activity conducted under your curator account.

${OWNER} reserves the right to revoke curator access at any time, with or without cause, without liability to you.`,
  },
  {
    title: "7. Content and Provenance Records",
    body: `Artifact metadata, provenance records, and associated content uploaded to the Service by curators remain the property of the respective institution or individual. By uploading content, you grant ${OWNER} a non-exclusive, royalty-free license to display and distribute that content as part of the Service.

${OWNER} does not guarantee the accuracy, completeness, or authenticity of any provenance records. The blockchain record is a tamper-evident ledger of what was submitted; it does not independently verify the truth of the underlying claims.`,
  },
  {
    title: "8. Disclaimer of Warranties",
    body: `THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED. TO THE FULLEST EXTENT PERMITTED BY LAW, ${OWNER.toUpperCase()} DISCLAIMS ALL WARRANTIES, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE, NON-INFRINGEMENT, AND ANY WARRANTIES ARISING FROM COURSE OF DEALING OR USAGE OF TRADE.

WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE, SECURE, OR FREE OF VIRUSES OR OTHER HARMFUL COMPONENTS.`,
  },
  {
    title: "9. Limitation of Liability",
    body: `TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT SHALL ${OWNER.toUpperCase()} BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, PUNITIVE, OR EXEMPLARY DAMAGES, INCLUDING BUT NOT LIMITED TO LOSS OF PROFITS, DATA, GOODWILL, OR OTHER INTANGIBLE LOSSES, ARISING OUT OF OR IN CONNECTION WITH YOUR USE OF OR INABILITY TO USE THE SERVICE.

IN NO EVENT SHALL OUR TOTAL LIABILITY TO YOU FOR ALL CLAIMS ARISING OUT OF OR RELATED TO THESE TERMS OR THE SERVICE EXCEED THE AMOUNT YOU PAID TO US IN THE TWELVE MONTHS PRECEDING THE CLAIM.`,
  },
  {
    title: "10. Indemnification",
    body: `You agree to indemnify, defend, and hold harmless ${OWNER}, and their respective officers, directors, employees, and agents, from and against any claims, liabilities, damages, judgments, awards, losses, costs, expenses, or fees (including reasonable attorneys' fees) arising out of or relating to your violation of these Terms or your use of the Service.`,
  },
  {
    title: "11. Governing Law and Dispute Resolution",
    body: `These Terms shall be governed by and construed in accordance with the laws of the United States of America, without regard to its conflict of law provisions. Any disputes arising under or in connection with these Terms shall be subject to the exclusive jurisdiction of the courts located in the United States.

You agree to first attempt to resolve any dispute informally by contacting us. If a dispute cannot be resolved informally within 30 days, it shall be resolved by binding arbitration in accordance with the rules of the American Arbitration Association.`,
  },
  {
    title: "12. Contact Information",
    body: `For licensing inquiries, permissions, legal notices, or questions about these Terms, please contact:

${CONTACT}
CryptoArtkive — Blockchain Provenance for Cultural Heritage

Unauthorized use of this platform or its intellectual property may result in civil and criminal penalties to the fullest extent permitted by law.`,
  },
];

export default function Terms() {
  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <div className="flex items-center gap-3 mb-2">
        <Scale className="w-7 h-7 text-primary" />
        <h1 className="text-2xl font-bold">Terms of Service</h1>
      </div>
      <p className="text-muted-foreground mb-2">
        Effective Date: {EFFECTIVE_DATE}
      </p>
      <p className="text-muted-foreground mb-10">
        Please read these Terms carefully before using CryptoArtkive. By accessing the platform, you agree to be bound by these Terms.
      </p>

      <div className="space-y-8">
        {sections.map((section, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.4 }}
            className="border border-border/40 rounded-lg p-6 bg-white/5"
          >
            <h2 className="text-base font-semibold text-foreground mb-3">{section.title}</h2>
            <div className="space-y-3">
              {section.body.split("\n\n").map((para, j) => (
                <p key={j} className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {para}
                </p>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mt-10 pt-6 border-t border-border/30 flex flex-col items-center gap-3">
        <Link
          href="/legal"
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          View Legal Disclosures — Immutability, Non-Custodial, Network Risk &amp; Sanctions
        </Link>
        <p className="text-xs text-muted-foreground/60 text-center tracking-wide">
          Concept, Code &amp; Design — Property of Erie Art Company &amp; Brad Ford &copy; 2026 &nbsp;·&nbsp; All Rights Reserved
        </p>
      </div>
    </div>
  );
}
