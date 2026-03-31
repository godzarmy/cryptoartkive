import { useState } from "react";
import { motion } from "framer-motion";
import {
  Landmark,
  LayoutDashboard,
  Library,
  Eye,
  History,
  ShoppingBag,
  FileText,
  ShieldCheck,
  PlusCircle,
  Megaphone,
  Lock,
  Users,
  BookOpen,
  ChevronRight,
} from "lucide-react";

const VISITOR_SECTIONS = [
  {
    icon: Landmark,
    title: "Landing Page",
    path: "/",
    steps: [
      "The landing page is the first thing you see when you visit CryptoArtkive.",
      "Read about the platform's core capabilities: Immutable Provenance, Gasless Minting, Loan Management, and Edition Fundraising.",
      "See how CryptoArtkive works in four steps: Register, Fingerprint, Mint, and Track.",
      'Click "Explore the Archive" to enter the Dashboard, or click "NFT Store" to jump directly to the store.',
      "Scroll to the footer for links to the User Guide, Pitch Video, and the on-chain smart contract.",
    ],
  },
  {
    icon: LayoutDashboard,
    title: "Dashboard",
    path: "/dashboard",
    steps: [
      'Click "Explore the Archive" on the landing page or navigate to Dashboard in the sidebar.',
      "View real-time statistics: total artifacts in the registry, minted tokens, active loans, and provenance events.",
      "See a classification breakdown showing how many Paintings, Sculptures, Photographs, and other categories are registered.",
      "Scroll down to see the recent provenance activity feed showing the latest events across all public artifacts.",
    ],
  },
  {
    icon: Library,
    title: "Collection",
    path: "/collection",
    steps: [
      'Click "Collection" in the sidebar to browse all public artifacts.',
      "Use the search bar to find artifacts by title, artist name, or inventory number.",
      "Filter by classification using the dropdown (Painting, Sculpture, Photograph, Print, Drawing, Textile, Ceramic, Mixed Media).",
      "Each card shows the artifact image, title, artist, classification, and status (In Vault or On Loan).",
      "Click any artifact card to view its full detail page.",
    ],
  },
  {
    icon: Eye,
    title: "Artifact Detail",
    path: "/artifact/:id",
    steps: [
      "Click on any artifact from the Collection to open its detail page.",
      "View complete metadata: title, artist, date, classification, medium, dimensions, and description.",
      "See the cryptographic identity section: SHA-256 hash, IPFS Metadata CID, Token ID, and the smart contract address on Polygonscan.",
      "Scroll to the Provenance Ledger to see the full timeline of events: archiving, minting, transfers, loans, and metadata updates.",
      'Click "Export Certificate" to generate a printable provenance certificate for the artifact.',
    ],
  },
  {
    icon: History,
    title: "Active Loans",
    path: "/loans",
    steps: [
      'Click "Active Loans" in the sidebar to view all inter-institutional loans.',
      "See which artifacts are currently on loan, which institution borrowed them, and the loan duration.",
      "View historical loans that have been concluded, including return dates.",
    ],
  },
  {
    icon: ShoppingBag,
    title: "NFT Store",
    path: "/store",
    steps: [
      'Click "NFT Store" in the sidebar to browse active fundraising campaigns.',
      "Each campaign shows the edition artwork, title, price, and how many editions remain.",
      "Click a campaign to see full details and purchase options.",
      "Purchase with credit card (via Stripe) by entering your email and wallet address.",
      "Purchase with MATIC by connecting your wallet and confirming the transaction.",
      "Purchase with MUSE tokens by approving the token spend and then minting.",
    ],
  },
  {
    icon: FileText,
    title: "Pitch Video",
    path: "/video",
    steps: [
      'Scroll to the bottom of the landing page and click "Pitch Video" in the footer.',
      "The video is an animated explainer (~60 seconds) covering what CryptoArtkive does and why it matters.",
      "Scenes include: The Problem (fraud and disputes in provenance), Market Opportunity ($68B market, 95K+ museums), key features, and a live platform demo.",
      "The video loops automatically. Click the Back button in the top-left to return to the landing page.",
    ],
  },
  {
    icon: Users,
    title: "Role Switcher",
    path: null,
    steps: [
      "In the sidebar, you'll see a role indicator showing either \"Public Visitor\" or \"Curator\".",
      "Click the dropdown to switch between roles.",
      "As a Public Visitor, you can browse all public artifacts, view loans, and use the NFT Store.",
      "Switching to Curator requires the Curator API Key (you'll be prompted to enter it).",
    ],
  },
];

const CURATOR_SECTIONS = [
  {
    icon: ShieldCheck,
    title: "Becoming a Curator",
    path: null,
    steps: [
      "Click the role dropdown in the sidebar (shows \"Public Visitor\" by default).",
      "Select \"Curator\" from the dropdown menu.",
      "Enter the Curator API Key when prompted. This key is provided by the system administrator.",
      "Once verified, the sidebar will update to show additional curator-only navigation items.",
      "Your curator session persists until you switch back to Public Visitor or clear your browser data.",
    ],
  },
  {
    icon: PlusCircle,
    title: "Register Artifact",
    path: "/register",
    steps: [
      'Click "Register Artifact" in the curator sidebar to open the registration form.',
      "Fill in required fields: Title, Artist, Classification, and Inventory Number.",
      "Add optional details: date, medium, dimensions, description, provenance text, and image URL.",
      "Set visibility to Public (visible to all visitors) or Private (curator-only).",
      'Click "Register" to add the artifact to the blockchain registry.',
      "For bulk imports: switch to the Bulk Import tab, upload a CSV file with your artifact data, review the validation preview, and click Import.",
    ],
  },
  {
    icon: Eye,
    title: "Managing Artifacts",
    path: "/artifact/:id",
    steps: [
      "Navigate to any artifact's detail page from the Collection.",
      'Click "Edit" to modify the artifact\'s metadata (title, artist, description, dates, etc.).',
      "Toggle visibility between Public and Private using the visibility button in the header.",
      'Click "Ingest" to trigger SHA-256 fingerprinting and IPFS metadata upload for the artifact.',
      'Click "Gasless Mint" to mint the artifact as an ERC-721 token without paying gas fees (relayed transaction).',
      'Alternatively, click "Self-Mint" to mint using your own connected wallet and pay gas directly.',
      "After minting, the artifact receives a Token ID and is permanently recorded on the Polygon blockchain.",
    ],
  },
  {
    icon: History,
    title: "Loan Management",
    path: "/loans/new",
    steps: [
      'Click "Active Loans" in the sidebar, then click "New Loan" to initiate a loan.',
      "Select an available artifact from the dropdown (only unminted or vault-status artifacts are eligible).",
      "Enter the borrowing institution's name and wallet address.",
      "Set the loan start and end dates.",
      "Optionally attach an agreement document CID (IPFS hash of the loan agreement).",
      'Click "Create Loan" to record the loan on-chain. The artifact status changes to "On Loan".',
      'To conclude a loan, go to Active Loans, find the loan, and click "Conclude." The artifact returns to vault status.',
    ],
  },
  {
    icon: Megaphone,
    title: "Fundraising Campaigns",
    path: "/fundraising",
    steps: [
      'Click "Fundraising" in the curator sidebar to view all campaigns.',
      "See campaign stats: active campaigns, total editions sold, and total proceeds.",
      'Click "New Campaign" to create a fundraising edition.',
      "Upload a campaign image (it will be ingested to IPFS automatically).",
      "Set the edition size (how many NFTs can be minted) and prices in USD, MATIC, and/or MUSE tokens.",
      "Enter the recipient wallet address where proceeds will be sent.",
      'Click "Create Campaign" to launch. The campaign appears in the public NFT Store.',
      'For crypto purchases to work, click "Register On-Chain" to deploy the campaign to the smart contract.',
      "Monitor sales, pause, or cancel campaigns from the Fundraising dashboard.",
    ],
  },
  {
    icon: Lock,
    title: "Private Artifacts",
    path: null,
    steps: [
      "Private artifacts are only visible to curators. Public visitors cannot see them in the Collection or search results.",
      "When registering a new artifact, set visibility to \"Private\" to keep it hidden from the public.",
      "On any artifact detail page, use the visibility toggle to switch between Public and Private at any time.",
      "Private artifacts show a \"Private\" badge (eye-off icon) on their card in the Collection view.",
      "All provenance events, loans, and metadata for private artifacts remain accessible to curators.",
      "Dashboard statistics only include public artifacts to avoid leaking information about private holdings.",
    ],
  },
];

function Section({
  section,
  index,
}: {
  section: (typeof VISITOR_SECTIONS)[0];
  index: number;
}) {
  const Icon = section.icon;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className="mb-8"
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
          <Icon className="w-4.5 h-4.5 text-primary" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">{section.title}</h3>
        {section.path && (
          <code className="text-xs text-muted-foreground bg-white/5 px-2 py-0.5 rounded border border-border/30 ml-auto">
            {section.path}
          </code>
        )}
      </div>
      <ol className="space-y-2.5 pl-12">
        {section.steps.map((step, i) => (
          <li key={i} className="flex gap-3 text-sm text-muted-foreground leading-relaxed">
            <ChevronRight className="w-3.5 h-3.5 text-primary/60 mt-1 flex-shrink-0" />
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </motion.div>
  );
}

export default function Guide() {
  const [tab, setTab] = useState<"visitor" | "curator">("visitor");
  const sections = tab === "visitor" ? VISITOR_SECTIONS : CURATOR_SECTIONS;

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <div className="flex items-center gap-3 mb-2">
        <BookOpen className="w-7 h-7 text-primary" />
        <h1 className="text-2xl font-bold">User Guide</h1>
      </div>
      <p className="text-muted-foreground mb-8">
        Learn how to navigate and use CryptoArtkive. Select your role below.
      </p>

      <div className="flex gap-2 mb-10">
        <button
          onClick={() => setTab("visitor")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 border ${
            tab === "visitor"
              ? "bg-primary/10 border-primary/30 text-primary"
              : "bg-white/5 border-border/50 text-muted-foreground hover:text-foreground hover:border-border"
          }`}
        >
          <Users className="w-4 h-4" />
          Visitor Guide
        </button>
        <button
          onClick={() => setTab("curator")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 border ${
            tab === "curator"
              ? "bg-primary/10 border-primary/30 text-primary"
              : "bg-white/5 border-border/50 text-muted-foreground hover:text-foreground hover:border-border"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Curator Guide
        </button>
      </div>

      <motion.div
        key={tab}
        initial={{ opacity: 0, x: tab === "visitor" ? -20 : 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
      >
        {sections.map((section, i) => (
          <Section key={section.title} section={section} index={i} />
        ))}
      </motion.div>
    </div>
  );
}
