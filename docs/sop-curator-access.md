# SOP: Granting Curator Access to an Organisation

**System:** CryptoArtkive  
**Applies To:** Platform Administrators, Institution Administrators  
**Last Updated:** April 2026

---

## Overview

This document describes the three pathways through which an organisation and its staff gain curator access to CryptoArtkive. "Curator" access means the ability to register artworks, manage loans, and create fundraising campaigns within an organisation's archive.

---

## Path 1 — Self-Service Onboarding (Recommended for New Institutions)

**Used when:** A new institution wants to set up their own archive independently.

**Steps:**

1. Direct the institution's representative to `/onboard`.
2. The representative completes the multi-step form:
   - Organisation name, type, and slug
   - Admin contact name, email, and password
3. On submission, the system:
   - Creates the organisation in the database
   - Creates the first user account with `admin` role
   - Sends a welcome email with temporary credentials (requires SMTP to be configured — see note below)
4. The admin logs in at `/<org-slug>/account` using the temporary password.
5. The system immediately prompts the admin to set a permanent password.
6. The admin now has full curator + admin access.

> **Note on email:** If SMTP secrets (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`) are not configured in the environment, the temporary password is displayed on-screen at the end of the onboarding flow and must be communicated to the user manually.

---

## Path 2 — Platform Admin Creates the Organisation (Manual / Assisted Provisioning)

**Used when:** A platform administrator is setting up an org on behalf of an institution, or when the Partner Application workflow results in an approval.

**Steps:**

1. Platform admin navigates to `/admin`.
2. Enter the master admin key in the **Admin Key** field.
3. Switch to the **Create Organisation** tab.
4. Fill in:
   - **Slug** — lowercase, hyphens only (e.g., `metropolitan-museum`)
   - **Organisation Name** — full display name
   - **Logo URL** — optional
   - **Curator API Key** — a SHA-256 hash of a secret key you choose (generate the raw key securely; the hash is what gets stored)
5. Click **Create Organisation**.
6. Communicate the raw curator key to the institution out-of-band (e.g., secure email).
7. Institution staff enter the raw key when prompted in the sidebar or login flow; the system hashes and validates it on each request.

> **Generating a SHA-256 hash:** Run `echo -n "your-raw-key" | sha256sum` in a terminal, or use any SHA-256 tool. Store the raw key in a password manager — it cannot be recovered from the hash.

---

## Path 3 — Inviting Additional Team Members Within an Organisation

**Used when:** An org admin wants to give curator or admin access to additional staff.

**Prerequisites:** At least one `admin` user must already exist for the organisation (via Path 1 or Path 2).

**Steps:**

1. Admin logs in and navigates to `/<org-slug>/account`.
2. Select the **Team** tab.
3. Click **Invite Team Member**.
4. Enter:
   - **Full Name**
   - **Email Address**
   - **Role** — `Curator` (read/write collection) or `Admin` (full settings access)
5. Click **Send Invite**.
6. The system creates the user with a temporary password, which is either:
   - Emailed automatically (if SMTP is configured), or
   - Displayed on-screen for the admin to relay manually.
7. The invited user logs in at `/<org-slug>/account` and is prompted to change their password immediately.

---

## Partner Application → Provisioning Flow

The `/partner` page collects partnership interest from prospective institutions. Approval of an application does **not** automatically provision access — it must be followed by manual provisioning:

| Step | Action | Who |
|------|--------|-----|
| 1 | Institution submits application at `/partner` | Institution |
| 2 | Platform admin reviews applications at `/admin` → **Partnership Applications** tab | Platform Admin |
| 3 | Admin clicks **Approve & Send Invite** | Platform Admin |
| 4 | Admin provisions the org using **Path 1** (send them to `/onboard`) or **Path 2** (create it manually) | Platform Admin |
| 5 | Admin communicates credentials to the institution | Platform Admin |

---

## Access Summary Table

| Pathway | Who Initiates | Org Created? | User Created? | Auth Type |
|---------|--------------|--------------|---------------|-----------|
| Self-service onboard (`/onboard`) | Institution | Yes | Yes (admin) | JWT (email + password) |
| Admin panel (`/admin`) | Platform Admin | Yes | No — key only | Curator API Key (SHA-256) |
| Team invitation (`/account → Team`) | Org Admin | No | Yes | JWT (email + password) |
| Partner approval (`/admin → Applications`) | Platform Admin | No (manual follow-up) | No | Depends on follow-up path |

---

## Troubleshooting

| Issue | Resolution |
|-------|-----------|
| User never received welcome email | Check that `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` are set in environment secrets. Relay the on-screen temporary password manually. |
| Curator key not working | Verify the stored value is the SHA-256 hash of the raw key (not the raw key itself). Re-hash if unsure. |
| "Invalid credentials" on login | Confirm the user is logging in under the correct org slug (`/<org-slug>/account`). Credentials are org-scoped. |
| Admin cannot invite team members | Confirm the logged-in user has `admin` role (not `curator`). Only admins see the **Invite Team Member** button. |
