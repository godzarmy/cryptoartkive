# Museum Archive — Python Ingestion Pipeline

Batch or single-artwork ingestion tool that implements the full data pipeline:

1. **SHA-256 fingerprinting** — cryptographic DNA of the original file
2. **IPFS upload** — image pinned to IPFS via Pinata
3. **Linked Art JSON-LD** — CIDOC-CRM compliant metadata construction
4. **Metadata upload** — JSON-LD pinned to IPFS
5. **Token URI output** — ready for on-chain minting

## Setup

```bash
pip install -r requirements.txt
```

Configure your Pinata credentials (optional — pipeline runs in demo mode without them):

```bash
cp .env.example .env
# Edit .env with your Pinata API keys
```

## Single Artwork

```bash
# Demo mode (no image file)
python ingest.py

# With an image file
python ingest.py --file ./scans/raphael_portrait.jpg
```

## Batch from CSV

```bash
python ingest.py --batch artworks_sample.csv
```

CSV format:
```
inventory_number,title,artist,date_display,date_start,date_end,classification,medium,dimensions,file_path
INV-1024,Portrait of a Young Man,Raphael,c. 1513-1514,1513-01-01,1514-12-31,Painting,Oil on panel,72 x 56 cm,./scans/raphael.jpg
```

Results are saved to `artworks_sample_results.json`.

## Output

After ingestion, you'll receive a Token URI in the format:

```
ipfs://QmMetadataCID
```

Use this with the smart contract:

```solidity
museum.archiveArtifact("ipfs://QmMetadataCID", "INV-1024")
```

Or via the Curator Dashboard → Register Artwork → Ingest to IPFS → Save to Archive.

## Linked Art Metadata Structure

The generated JSON-LD follows the [Linked Art](https://linked.art/) profile of CIDOC-CRM:

```json
{
  "@context": "https://linked.art/ns/v1/linked-art.json",
  "type": "HumanMadeObject",
  "classified_as": [{ "id": "http://vocab.getty.edu/aat/300033618", "_label": "Painting" }],
  "produced_by": { "carried_out_by": [{ "_label": "Raphael" }] },
  "digests": [{ "value": "sha256hash...", "_label": "SHA-256" }]
}
```
