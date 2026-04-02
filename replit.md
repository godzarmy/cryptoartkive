# Museum Archive — Blockchain Provenance & Loan Management System

### Overview
The Museum Archive project is a full-stack system designed for the GLAM sector, offering gasless artwork provenance and loan management capabilities on EVM blockchains. Its core purpose is to provide a robust, secure, and transparent platform for museums, galleries, libraries, and archives to manage their collections. Key capabilities include artwork registration, immutable provenance tracking, loan management, and NFT-based fundraising. The system is built with a multi-tenant SaaS architecture, allowing each institution to operate with isolated data.

### User Preferences
The user prefers a modular and organized codebase, as evidenced by the monorepo structure and clear separation of concerns (API, UI, contracts, ingestion, libraries). The user values strong typing and data validation, utilizing Zod for schema validation and Orval for API client code generation from an OpenAPI specification. The user also prioritizes security, as demonstrated by the detailed security hardening measures implemented across the application, including environment variable management, strict CORS policies, and robust transaction handling. The user prefers the agent to make changes to the existing codebase when implementing new features or fixing bugs, ensuring the overall architectural integrity of the project.

### System Architecture
The project is structured as a pnpm monorepo.
- **Frontend:** Built with React, Vite, Tailwind CSS, and shadcn/ui, providing a responsive and modern user interface. It includes a public-facing landing page, a curator's dashboard, collection views, artifact details, and NFT store pages.
- **Backend (API Server):** An Express 5 application built with Node.js 24, handling all API requests. It uses PostgreSQL as the database with Drizzle ORM for schema management and interactions. Zod is extensively used for request validation.
- **Smart Contracts:** Developed in Solidity 0.8.20 using Hardhat, implementing ERC-721 for artwork NFTs and ERC-1155 for fundraising editions, with EIP-2771 for gasless transactions. Role-based access control is implemented for critical functions.
- **Ingestion Pipeline:** A Python-based pipeline for processing artwork data, including SHA-256 hashing, IPFS uploads via Pinata, and Linked Art / CIDOC-CRM JSON-LD metadata generation.
- **Multi-Tenant SaaS:** The system supports isolated multi-tenant data through path-based routing (`/:orgSlug/`). Each organization has its own isolated artifacts, loans, and fundraiser campaigns, managed via `organisations` table and `orgId` foreign keys.
- **Authentication & Authorization:** API key-based authentication with `requireApiKey` middleware, supporting both global and per-organization curator keys. Roles (`CURATOR_ROLE`, `REGISTRAR_ROLE`, `DEFAULT_ADMIN_ROLE`) are defined within smart contracts.
- **Data Model:** Core database tables include `artifacts` (artwork records), `provenance_events` (immutable event log), `loans` (loan agreements), `fundraiser_campaigns`, and `fundraiser_purchases`.
- **UI/UX Decisions:** The application features a clean, professional design using Tailwind CSS and shadcn/ui. The landing page includes scroll animations for an engaging user experience. Navigation is clearly structured with a sidebar.
- **Technical Implementations:**
    - Bulk CSV import functionality with server-side validation and atomic database transactions.
    - Private artifact mode controlled by `visibility` settings.
    - NFT Fundraising via ERC-1155 contracts, supporting both crypto wallet and Stripe credit card payments with robust webhook handling.
    - Analytics Dashboard providing real-time aggregated statistics.
    - Security hardening measures include secret management via Replit Secrets, tightened CORS, and robust contract logic.

### Codebase Health (Last Updated: April 2026)
- **TypeScript errors:** 0 — all three packages (`@workspace/db`, `@workspace/api-zod`, `@workspace/api-server`) pass `tsc --noEmit` clean
- **DB indexes:** 10 covering `artifacts.org_id/visibility/token_id/on_loan`, `loans.org_id/artifact_id/status`, `fundraiser_campaigns.org_id/status`
- **Dead code removed:** email-auth system (curatorsTable, password-resets schema, mailer.ts, reset-password page, bcryptjs, nodemailer) fully removed
- **CORS:** regex-based localhost matching (no hardcoded ports)
- **`POST /api/orgs`:** Zod-validated with slug format, length, and curatorKey strength checks
- **Query params:** `ListArtifactsQueryParams` includes `search`, `limit`, `page` for pagination and full-text filtering
- **Pending (no upstream fix):** elliptic CVE-2025-14505 inherited via viem blockchain stack

### External Dependencies
- **PostgreSQL:** Primary database for storing application data.
- **Pinata:** IPFS pinning service for decentralized storage of artwork media and metadata.
- **EVM Blockchains:** Primarily Polygon Amoy testnet for smart contract deployment and interactions.
- **Stripe:** Payment gateway for credit card transactions in NFT fundraising.
- **OpenZeppelin:** Standardized and secure smart contract libraries (ERC-721, ERC-1155).
- **wagmi:** React Hooks for Ethereum.
- **Drizzle ORM:** TypeScript ORM for PostgreSQL.
- **Orval:** OpenAPI client code generator for React Query hooks and Zod schemas.