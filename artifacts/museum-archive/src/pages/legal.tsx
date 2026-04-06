import { motion } from "framer-motion";
import {
  Lock,
  Key,
  AlertTriangle,
  Globe,
  ShieldAlert,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { Link } from "wouter";

const EFFECTIVE_DATE = "April 4, 2026";
const OWNER = "Erie Art Company and Brad Ford";
const PRODUCT = "CryptoArtkive";
const NETWORK = "Polygon (MATIC) Amoy Testnet / Polygon Mainnet";

const provisions = [
  {
    id: "immutability",
    icon: Lock,
    badge: "PERMANENT RECORD",
    badgeColor: "text-amber-400 bg-amber-400/10 border-amber-400/30",
    iconColor: "text-amber-400",
    borderColor: "border-amber-400/20",
    title: "Immutability Disclaimer",
    subtitle: "Blockchain data is permanent and irrevocable.",
    body: [
      `By using ${PRODUCT} to provision, register, or commit any artifact metadata, provenance record, loan event, minting transaction, or any other data to the blockchain, you explicitly acknowledge and agree that such data is permanently and irrevocably written to the ${NETWORK} distributed ledger.`,
      `${OWNER} operates as a software interface that facilitates interactions with public, permissionless blockchain networks. Once a transaction is confirmed on-chain — including but not limited to artifact registration, provenance fingerprinting, NFT minting, loan status updates, and edition fundraising events — neither ${OWNER} nor any affiliated party has the technical capability to alter, amend, delete, reverse, or otherwise modify that record in any way.`,
      `This immutability is a fundamental property of the underlying blockchain protocol and is not a policy decision by ${OWNER}. No support request, legal order, or operational instruction can cause data to be removed from a public blockchain once it has been confirmed by the network.`,
    ],
    callout: {
      heading: "Your explicit acknowledgment is required",
      items: [
        "You have reviewed all artifact metadata and provenance data for accuracy before submitting it to the blockchain.",
        "You understand that corrections, retractions, or deletions of on-chain records are not possible.",
        "You accept full responsibility for the completeness and truthfulness of any data you cause to be committed on-chain.",
        "You will not hold " + OWNER + " liable for any consequence arising from the permanent nature of blockchain records.",
      ],
    },
  },
  {
    id: "non-custodial",
    icon: Key,
    badge: "NON-CUSTODIAL",
    badgeColor: "text-blue-400 bg-blue-400/10 border-blue-400/30",
    iconColor: "text-blue-400",
    borderColor: "border-blue-400/20",
    title: "Non-Custodial Liability",
    subtitle: "We never hold, control, or have access to your digital assets.",
    body: [
      `${PRODUCT} is a non-custodial platform. This means the platform operates strictly as a software interface connecting users and institutions to public blockchain networks. ${OWNER} does not, at any time, hold, store, control, manage, or take custody of any digital assets, cryptocurrencies, NFTs, private keys, seed phrases, or wallet credentials belonging to any user or institution.`,
      `All digital assets associated with your account — including MATIC, MUSE tokens, and any NFT edition tokens — remain exclusively under your personal control via your own self-custodial wallet. ${OWNER} has no ability to freeze, transfer, recover, or interact with your assets in any way.`,
      `You are solely and entirely responsible for the security, safekeeping, and management of your own wallet(s), private keys, seed phrases (mnemonic recovery phrases), hardware wallet devices, and all access credentials. Loss of your private key or seed phrase constitutes permanent, unrecoverable loss of access to associated assets. ${OWNER} cannot restore, recover, or replace lost access under any circumstances.`,
      `${OWNER} will never request your private key, seed phrase, wallet password, or any sensitive wallet credential for any reason. Any communication claiming to be from ${PRODUCT} and requesting such information should be treated as fraudulent.`,
    ],
    callout: {
      heading: "Your security obligations",
      items: [
        "Store your private keys and seed phrases offline in a secure location you control exclusively.",
        "Never share your seed phrase or private key with any person, application, or website — including " + PRODUCT + " support.",
        "Verify all wallet connection prompts and transaction details carefully before approving.",
        "Understand that " + OWNER + " bears zero liability for asset loss resulting from wallet compromise, phishing, user error, or hardware failure.",
      ],
    },
  },
  {
    id: "network-risk",
    icon: AlertTriangle,
    badge: "EXPERIMENTAL TECHNOLOGY",
    badgeColor: "text-orange-400 bg-orange-400/10 border-orange-400/30",
    iconColor: "text-orange-400",
    borderColor: "border-orange-400/20",
    title: "Smart Contract & Network Risk",
    subtitle: "Blockchain networks and smart contracts carry inherent, unmitigatable risk.",
    body: [
      `${PRODUCT} relies on third-party, decentralized, permissionless blockchain networks — including but not limited to ${NETWORK} — and open-source smart contracts deployed to those networks. These networks and the software running on them are experimental in nature. They are operated by independent, globally distributed node operators over whom ${OWNER} has no authority, influence, or control.`,
      `Smart contracts are self-executing code deployed immutably on a blockchain. While ${PRODUCT}'s contracts have been designed with security in mind, no smart contract can be guaranteed free of bugs, vulnerabilities, or exploits. The broader Ethereum and EVM-compatible ecosystem has a documented history of smart contract vulnerabilities resulting in loss of user funds and data.`,
      `${OWNER} expressly assumes zero liability for any asset loss, data corruption, service interruption, or any other harm caused by: network outages or downtime on any blockchain network; validator or node failures; congestion, gas price spikes, or transaction failures; hard forks, protocol upgrades, or chain reorganizations; bugs, exploits, or vulnerabilities in ${PRODUCT}'s smart contracts or any third-party contract it interacts with; failures of IPFS nodes, Pinata, or any other decentralized storage infrastructure; or actions of third-party relayers, bridges, or oracle services.`,
      `By using the Service, you acknowledge that you understand and accept these risks in their entirety. You agree that you will not hold ${OWNER} responsible for losses attributable to the above conditions or any other risks inherent to operating on public blockchain networks.`,
    ],
    callout: {
      heading: "Risk acknowledgment",
      items: [
        "You understand that blockchain networks may experience outages, forks, or irreversible failures.",
        "You accept that smart contract bugs or exploits may result in permanent loss of digital assets.",
        "You accept that decentralized storage (IPFS/Pinata) may experience data unavailability.",
        "You agree " + OWNER + " is not liable for any loss caused by network, protocol, or contract-level failures.",
        "You confirm you are not investing funds you cannot afford to lose in any digital asset on this platform.",
      ],
    },
  },
  {
    id: "sanctions-aml",
    icon: Globe,
    badge: "LEGAL COMPLIANCE REQUIRED",
    badgeColor: "text-red-400 bg-red-400/10 border-red-400/30",
    iconColor: "text-red-400",
    borderColor: "border-red-400/20",
    title: "Sanctions & AML Compliance",
    subtitle: "Users must warrant they are in full compliance with international financial regulations.",
    body: [
      `Access to and use of ${PRODUCT} is conditional upon your compliance with all applicable laws, regulations, executive orders, and international conventions relating to economic sanctions, anti-money laundering (AML), counter-terrorism financing (CTF), and related financial crime prevention measures — including but not limited to those administered or enforced by the U.S. Office of Foreign Assets Control (OFAC), the United Nations Security Council, the European Union, His Majesty's Treasury (UK), and the Financial Action Task Force (FATF).`,
      `By accessing or using the Service, you represent, warrant, and covenant that: (a) you are not a Specially Designated National (SDN) or Blocked Person as listed by OFAC; (b) you are not located in, ordinarily resident in, or organized under the laws of a country or territory subject to a comprehensive OFAC sanctions program (including but not limited to Cuba, Iran, North Korea, Russia, Syria, and the Crimea, Donetsk, and Luhansk regions of Ukraine); (c) you are not acting on behalf of, or for the benefit of, any sanctioned person, entity, country, or territory; and (d) your use of the Service does not involve funds or assets derived from any illegal activity.`,
      `You further warrant that you will not use the Service — including its artifact registration, provenance tracking, NFT minting, token transfers, or any other functionality — to engage in, facilitate, disguise, or conceal money laundering, terrorist financing, tax evasion, sanctions evasion, or any other violation of applicable financial crime laws.`,
      `${OWNER} reserves the right to refuse, restrict, or terminate access to the Service, without notice, for any user or institution that ${OWNER} reasonably believes to be in violation of this provision or any applicable law. ${OWNER} may cooperate with applicable law enforcement and regulatory authorities and may be required to disclose information about users in connection with legal process or regulatory inquiry.`,
    ],
    callout: {
      heading: "Your legal warranties",
      items: [
        "You are not a Specially Designated National (SDN) or subject to OFAC, EU, UN, or UK sanctions.",
        "You are not located in or a national of a comprehensively sanctioned jurisdiction.",
        "You are not using the platform to launder money, finance terrorism, or evade financial regulations.",
        "You will immediately cease use and notify " + OWNER + " if your compliance status changes.",
        "You understand violation of this provision may result in immediate account termination and referral to authorities.",
      ],
    },
  },
];

export default function Legal() {
  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <div className="flex items-center gap-3 mb-2">
        <ShieldAlert className="w-7 h-7 text-primary" />
        <h1 className="text-2xl font-bold">Legal Disclosures</h1>
      </div>
      <p className="text-muted-foreground mb-1">Effective Date: {EFFECTIVE_DATE}</p>
      <p className="text-muted-foreground mb-2 text-sm leading-relaxed">
        The following disclosures govern your use of {PRODUCT}. Each section addresses a distinct legal obligation. By using the platform you confirm that you have read, understood, and agreed to all provisions below.
      </p>
      <p className="text-sm text-muted-foreground/70 mb-10">
        These disclosures supplement the{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-foreground transition-colors">
          Terms of Service
        </Link>
        . In the event of a conflict, the Terms of Service shall govern.
      </p>

      <div className="space-y-10">
        {provisions.map((p, i) => {
          const Icon = p.icon;
          return (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08, duration: 0.5 }}
              className={`border ${p.borderColor} rounded-xl overflow-hidden`}
            >
              <div className="bg-white/[0.03] px-6 pt-6 pb-5">
                <div className="flex items-start gap-4 mb-4">
                  <div className={`mt-0.5 p-2 rounded-lg bg-white/5 ${p.iconColor}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className={`text-[10px] font-bold tracking-widest px-2 py-0.5 rounded border ${p.badgeColor}`}>
                        {p.badge}
                      </span>
                    </div>
                    <h2 className="text-lg font-semibold text-foreground">{p.title}</h2>
                    <p className="text-sm text-muted-foreground mt-0.5">{p.subtitle}</p>
                  </div>
                </div>

                <div className="space-y-3 mb-6">
                  {p.body.map((para, j) => (
                    <p key={j} className="text-sm text-muted-foreground leading-relaxed">
                      {para}
                    </p>
                  ))}
                </div>

                <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs font-semibold text-foreground/80 uppercase tracking-wider mb-3">
                    {p.callout.heading}
                  </p>
                  <ul className="space-y-2">
                    {p.callout.items.map((item, k) => (
                      <li key={k} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <ChevronRight className="w-3.5 h-3.5 mt-0.5 shrink-0 text-primary/60" />
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.5 }}
        className="mt-10 rounded-xl border border-border/40 bg-white/[0.03] p-6"
      >
        <h2 className="text-base font-semibold mb-2">Entire Agreement</h2>
        <p className="text-sm text-muted-foreground leading-relaxed mb-4">
          These Legal Disclosures, together with the{" "}
          <Link href="/terms" className="underline underline-offset-2 hover:text-foreground transition-colors">
            Terms of Service
          </Link>
          , constitute the entire agreement between you and {OWNER} regarding the subject matter herein. If any provision of these Disclosures is found to be unenforceable, the remaining provisions shall remain in full force and effect.
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          For legal notices, compliance inquiries, or sanctions-related matters, contact{" "}
          <span className="text-foreground/80">{OWNER}</span> through the contact information provided on this platform.
        </p>
        <div className="mt-4 pt-4 border-t border-border/30 flex flex-wrap gap-4 text-sm">
          <Link href="/terms" className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors">
            <ExternalLink className="w-3.5 h-3.5" /> Terms of Service
          </Link>
          <Link href="/about" className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors">
            <ExternalLink className="w-3.5 h-3.5" /> About CryptoArtkive
          </Link>
        </div>
      </motion.div>

      <div className="mt-8 pt-6 border-t border-border/30 text-xs text-muted-foreground/60 text-center tracking-wide">
        Concept, Code &amp; Design — Property of Erie Art Company &amp; Brad Ford &copy; 2026 &nbsp;·&nbsp; All Rights Reserved
      </div>
    </div>
  );
}
