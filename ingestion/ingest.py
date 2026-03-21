#!/usr/bin/env python3
"""
Museum Archive — Artwork Ingestion Pipeline
============================================
Implements the full ingestion workflow described in:
  "Decentralized Architectures for Cultural Heritage" (Section 3)

Workflow for each artwork:
  1. Compute SHA-256 cryptographic fingerprint of the image file
  2. Upload image to IPFS via Pinata pinning service
  3. Construct Linked Art / CIDOC-CRM JSON-LD metadata
  4. Upload metadata JSON-LD to IPFS
  5. Print the Token URI (ipfs://<metadataCID>) ready for on-chain minting

Usage:
    # Single artwork (interactive)
    python ingest.py

    # Batch from CSV
    python ingest.py --batch artworks.csv

    # With a specific image file
    python ingest.py --file ./scans/raphael_portrait.jpg

Requirements:
    pip install requests python-dotenv

Environment Variables (in .env or system):
    PINATA_API_KEY           - Your Pinata API key
    PINATA_SECRET_API_KEY    - Your Pinata secret API key

CSV Format (for --batch mode):
    inventory_number,title,artist,date_display,date_start,date_end,classification,medium,dimensions,file_path
    INV-1024,Portrait of a Young Man,Raphael,c. 1513-1514,1513-01-01,1514-12-31,Painting,Oil on panel,72x56 cm,./scans/raphael.jpg
"""

import hashlib
import json
import os
import sys
import argparse
import csv
from datetime import datetime

try:
    import requests
except ImportError:
    print("Error: 'requests' package not found. Run: pip install requests")
    sys.exit(1)

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass  # dotenv optional; env vars can be set directly

# ─── Configuration ────────────────────────────────────────────────────────────

PINATA_API_KEY        = os.getenv("PINATA_API_KEY")
PINATA_SECRET_API_KEY = os.getenv("PINATA_SECRET_API_KEY")

PINATA_FILE_URL   = "https://api.pinata.cloud/pinning/pinFileToIPFS"
PINATA_JSON_URL   = "https://api.pinata.cloud/pinning/pinJSONToIPFS"
IPFS_GATEWAY      = "https://gateway.pinata.cloud/ipfs"

# Getty AAT URIs for semantic classification
GETTY_AAT = {
    "Painting":       "http://vocab.getty.edu/aat/300033618",
    "Drawing":        "http://vocab.getty.edu/aat/300033973",
    "Print":          "http://vocab.getty.edu/aat/300041273",
    "Sculpture":      "http://vocab.getty.edu/aat/300047090",
    "Photograph":     "http://vocab.getty.edu/aat/300046300",
    "Manuscript":     "http://vocab.getty.edu/aat/300028569",
    "Textile":        "http://vocab.getty.edu/aat/300014063",
    "Ceramic":        "http://vocab.getty.edu/aat/300151343",
    "HumanMadeObject":"http://vocab.getty.edu/aat/300133025",
}

# ─── Step 1: Cryptographic Fingerprinting ─────────────────────────────────────

def calculate_sha256(file_path: str) -> str:
    """
    Generates a SHA-256 hash of the file.
    Reads in 4 KB blocks to handle large high-res TIFFs/JPEGs.

    The SHA-256 hash serves as the cryptographic DNA of the digital file.
    Even a 1-pixel change produces a completely different hash.
    """
    sha256_hash = hashlib.sha256()
    try:
        with open(file_path, "rb") as f:
            for byte_block in iter(lambda: f.read(4096), b""):
                sha256_hash.update(byte_block)
        return sha256_hash.hexdigest()
    except FileNotFoundError:
        print(f"[ERROR] File not found: {file_path}")
        sys.exit(1)
    except IOError as e:
        print(f"[ERROR] Cannot read file: {e}")
        sys.exit(1)


# ─── Step 2: IPFS Upload ──────────────────────────────────────────────────────

def upload_file_to_ipfs(file_path: str) -> str | None:
    """
    Uploads a binary file to IPFS via Pinata.
    Returns the Content Identifier (CID) or None if IPFS not configured.
    """
    if not PINATA_API_KEY or not PINATA_SECRET_API_KEY:
        print("  [IPFS] Skipped — PINATA_API_KEY not set. Set env vars to enable.")
        return None

    headers = {
        "pinata_api_key": PINATA_API_KEY,
        "pinata_secret_api_key": PINATA_SECRET_API_KEY,
    }
    filename = os.path.basename(file_path)

    try:
        with open(file_path, "rb") as file_data:
            files = {"file": (filename, file_data)}
            response = requests.post(PINATA_FILE_URL, files=files, headers=headers, timeout=120)
            response.raise_for_status()
            cid = response.json()["IpfsHash"]
            print(f"  [IPFS] Image uploaded: {cid}")
            print(f"         Gateway: {IPFS_GATEWAY}/{cid}")
            return cid
    except requests.exceptions.Timeout:
        print("  [IPFS] Upload timed out. Check your network connection.")
        return None
    except requests.exceptions.RequestException as e:
        print(f"  [IPFS] Upload failed: {e}")
        return None


def upload_json_to_ipfs(metadata: dict) -> str | None:
    """
    Pins a JSON-LD metadata object to IPFS via Pinata.
    Returns the CID of the pinned metadata.
    """
    if not PINATA_API_KEY or not PINATA_SECRET_API_KEY:
        return None

    headers = {
        "pinata_api_key": PINATA_API_KEY,
        "pinata_secret_api_key": PINATA_SECRET_API_KEY,
        "Content-Type": "application/json",
    }
    try:
        response = requests.post(
            PINATA_JSON_URL,
            data=json.dumps(metadata, ensure_ascii=False),
            headers=headers,
            timeout=60,
        )
        response.raise_for_status()
        cid = response.json()["IpfsHash"]
        print(f"  [IPFS] Metadata uploaded: {cid}")
        return cid
    except requests.exceptions.RequestException as e:
        print(f"  [IPFS] Metadata upload failed: {e}")
        return None


# ─── Step 3: Linked Art JSON-LD Construction ──────────────────────────────────

def construct_linked_art_metadata(
    image_cid: str | None,
    sha256: str,
    artifact: dict,
) -> dict:
    """
    Constructs a Linked Art / CIDOC-CRM JSON-LD object.

    Linked Art (https://linked.art/) is a JSON-LD profile of the CIDOC Conceptual
    Reference Model (CRM), the international standard for cultural heritage metadata.

    Unlike flat schemas (Dublin Core, plain JSON), Linked Art describes events:
      E12 Production → P14 carried out by → E21 Person (artist)
    This granularity distinguishes "painted by" from "attributed to".

    Getty AAT URIs make terms machine-readable and unambiguous across institutions.
    """
    classification = artifact.get("classification", "HumanMadeObject")
    getty_uri = GETTY_AAT.get(classification, GETTY_AAT["HumanMadeObject"])

    metadata = {
        "@context": "https://linked.art/ns/v1/linked-art.json",
        "id": f"https://museum-archive.org/object/{artifact['inventory_number']}",
        "type": "HumanMadeObject",
        "_label": artifact["title"],
        "classified_as": [
            {
                "id": getty_uri,
                "type": "Type",
                "_label": classification,
            }
        ],
        "identified_by": [
            {
                "type": "Name",
                "content": artifact["title"],
                "classified_as": [
                    {
                        "id": "http://vocab.getty.edu/aat/300404670",
                        "type": "Type",
                        "_label": "Preferred Name",
                    }
                ],
            },
            {
                "type": "Identifier",
                "content": artifact["inventory_number"],
                "classified_as": [
                    {
                        "id": "http://vocab.getty.edu/aat/300312355",
                        "type": "Type",
                        "_label": "Inventory Number",
                    }
                ],
            },
        ],
        "produced_by": {
            "type": "Production",
            "timespan": {
                "type": "TimeSpan",
                "begin_of_the_begin": artifact.get("date_start"),
                "end_of_the_end": artifact.get("date_end"),
                "_label": artifact.get("date_display", ""),
            },
            "carried_out_by": [
                {
                    "type": "Person",
                    "_label": artifact["artist"],
                }
            ],
        },
        # SHA-256 cryptographic digest — the "DNA" of the original file
        "digests": [
            {
                "type": "Digest",
                "value": sha256,
                "classified_as": [
                    {
                        "id": "http://vocab.getty.edu/aat/300448087",
                        "type": "Type",
                        "_label": "SHA-256 Cryptographic Hash",
                    }
                ],
            }
        ],
        "created_at": datetime.utcnow().isoformat() + "Z",
    }

    # Optional: Physical dimensions
    if artifact.get("dimensions"):
        metadata["dimension"] = [
            {
                "type": "Dimension",
                "value": artifact["dimensions"],
                "unit": {"_label": "cm", "type": "MeasurementUnit"},
                "classified_as": [
                    {
                        "id": "http://vocab.getty.edu/aat/300055624",
                        "type": "Type",
                        "_label": "Dimensions",
                    }
                ],
            }
        ]

    # Optional: Medium / material
    if artifact.get("medium"):
        metadata["made_of"] = [
            {"type": "Material", "_label": artifact["medium"]}
        ]

    # Optional: IPFS image representation
    if image_cid:
        metadata["representation"] = [
            {
                "type": "VisualItem",
                "digitally_shown_by": [
                    {
                        "type": "DigitalObject",
                        "access_point": [
                            {
                                "id": f"{IPFS_GATEWAY}/{image_cid}",
                                "type": "DigitalObject",
                            }
                        ],
                        "format": "image/jpeg",
                        "identified_by": [
                            {
                                "type": "Identifier",
                                "content": f"ipfs://{image_cid}",
                                "classified_as": [
                                    {
                                        "id": "http://vocab.getty.edu/aat/300435704",
                                        "type": "Type",
                                        "_label": "IPFS Content Identifier (CID)",
                                    }
                                ],
                            }
                        ],
                    }
                ],
            }
        ]

    return metadata


# ─── Main Ingestion Pipeline ───────────────────────────────────────────────────

def ingest_artwork(artifact: dict, file_path: str | None = None) -> dict:
    """
    Runs the full ingestion pipeline for a single artwork.

    Returns a dict with all CIDs and the token URI.
    """
    inv = artifact.get("inventory_number", "UNKNOWN")
    print(f"\n{'═'*60}")
    print(f"  Ingesting: [{inv}] {artifact.get('title', '')}")
    print(f"{'═'*60}")

    # ── Step 1: SHA-256 Fingerprint ──────────────────────────────
    if file_path:
        print(f"\n[1/4] Computing SHA-256 for: {file_path}")
        sha256 = calculate_sha256(file_path)
        print(f"      Hash: {sha256}")
    else:
        print("\n[1/4] No file provided — generating placeholder hash from metadata")
        content = json.dumps(artifact, sort_keys=True)
        sha256 = hashlib.sha256(content.encode()).hexdigest()
        print(f"      Hash: {sha256}")

    # ── Step 2: Upload Image to IPFS ─────────────────────────────
    print("\n[2/4] Uploading image asset to IPFS...")
    image_cid = upload_file_to_ipfs(file_path) if file_path else None

    # ── Step 3: Build Linked Art JSON-LD ─────────────────────────
    print("\n[3/4] Constructing Linked Art / CIDOC-CRM JSON-LD...")
    metadata = construct_linked_art_metadata(image_cid, sha256, artifact)
    print(f"      Context: {metadata['@context']}")
    print(f"      Type:    {metadata['type']}")

    # ── Step 4: Upload Metadata to IPFS ──────────────────────────
    print("\n[4/4] Uploading metadata to IPFS...")
    metadata_cid = upload_json_to_ipfs(metadata)

    if not metadata_cid:
        # Generate a deterministic placeholder CID for offline/demo use
        metadata_cid = f"bafkreidemo{sha256[:20]}"
        print(f"  [IPFS] Using placeholder CID: {metadata_cid}")

    token_uri = f"ipfs://{metadata_cid}"

    print(f"\n{'─'*60}")
    print(f"  ✅ Ingestion Complete")
    print(f"  SHA-256:     {sha256}")
    print(f"  Image CID:   {image_cid or 'N/A (IPFS not configured)'}")
    print(f"  Metadata CID:{metadata_cid}")
    print(f"  Token URI:   {token_uri}")
    print(f"  → Ready for minting via archiveArtifact('{token_uri}', '{inv}')")
    print(f"{'─'*60}")

    return {
        "inventory_number": inv,
        "sha256_hash": sha256,
        "image_cid": image_cid,
        "metadata_cid": metadata_cid,
        "token_uri": token_uri,
        "linked_art_metadata": metadata,
    }


def ingest_from_csv(csv_path: str) -> list[dict]:
    """Batch ingest artworks from a CSV file."""
    results = []
    with open(csv_path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            file_path = row.pop("file_path", None)
            if file_path and not os.path.isfile(file_path):
                print(f"[WARN] File not found: {file_path} — skipping image upload")
                file_path = None
            result = ingest_artwork(row, file_path)
            results.append(result)

    output_path = csv_path.replace(".csv", "_results.json")
    with open(output_path, "w") as f:
        json.dump(results, f, indent=2)
    print(f"\n📄 Results written to: {output_path}")
    return results


# ─── CLI Entry Point ──────────────────────────────────────────────────────────

if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Museum Archive — Artwork Ingestion Pipeline (SHA-256 + IPFS + Linked Art)"
    )
    parser.add_argument("--file", help="Path to the artwork image file")
    parser.add_argument("--batch", help="Path to a CSV file for batch ingestion")
    args = parser.parse_args()

    if args.batch:
        print(f"\n🔄 Batch ingestion from: {args.batch}")
        ingest_from_csv(args.batch)
    else:
        # Demo artwork (single interactive mode)
        sample_artifact = {
            "inventory_number": "INV-1024",
            "title":            "Portrait of a Young Man",
            "artist":           "Raphael",
            "date_display":     "c. 1513–1514",
            "date_start":       "1513-01-01",
            "date_end":         "1514-12-31",
            "classification":   "Painting",
            "medium":           "Oil on panel",
            "dimensions":       "72 × 56 cm",
        }

        file_path = args.file  # None if not provided; pipeline handles it gracefully
        ingest_artwork(sample_artifact, file_path)
