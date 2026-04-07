import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { artifactsTable, provenanceTable } from "@workspace/db/schema";
import { loansTable } from "@workspace/db/schema";
import { fundraiserCampaignsTable, fundraiserPurchasesTable } from "@workspace/db/schema";
import { eq, and, or, ilike, sql, inArray, count, sum, isNotNull, desc } from "drizzle-orm";
import {
  CreateArtifactBody,
  UpdateArtifactBody,
  IngestArtifactBody,
  ListArtifactsQueryParams,
  BulkCreateArtifactsBody,
  ValidateCsvBody,
} from "@workspace/api-zod";
import crypto from "crypto";
import { logger } from "../lib/logger";
import { verifyUserToken } from "../lib/jwt";
import { parseIntParam, validateImageBase64, handleRouteError } from "./utils";

const ALLOWED_PROVENANCE_EVENTS = new Set([
  "ARCHIVED",
  "MINTED",
  "TRANSFERRED",
  "LOAN_INITIATED",
  "LOAN_CONCLUDED",
  "METADATA_UPDATED",
  "NOTE",
]);

const TX_HASH_RE = /^0x[0-9a-fA-F]{64}$/;

const router: IRouter = Router();

function mapArtifact(r: typeof artifactsTable.$inferSelect) {
  return {
    id: r.id,
    inventoryNumber: r.inventoryNumber,
    title: r.title,
    artist: r.artist,
    dateDisplay: r.dateDisplay,
    dateStart: r.dateStart ?? null,
    dateEnd: r.dateEnd ?? null,
    classification: r.classification,
    medium: r.medium ?? null,
    dimensions: r.dimensions ?? null,
    description: r.description ?? null,
    sha256Hash: r.sha256Hash ?? null,
    imageCid: r.imageCid ?? null,
    metadataCid: r.metadataCid ?? null,
    tokenId: r.tokenId ?? null,
    contractAddress: r.contractAddress ?? null,
    onLoan: r.onLoan,
    visibility: (r.visibility ?? "public") as "public" | "private",
    imageUrl: r.imageUrl ?? null,
    accessionDate: r.accessionDate ?? null,
    acquisitionMethod: r.acquisitionMethod ?? null,
    donorSource: r.donorSource ?? null,
    creditLine: r.creditLine ?? null,
    copyrightStatus: r.copyrightStatus ?? null,
    licensingAgreements: r.licensingAgreements ?? null,
    masterFileFormat: r.masterFileFormat ?? null,
    codecBitrate: r.codecBitrate ?? null,
    resolutionAspectRatio: r.resolutionAspectRatio ?? null,
    frameRate: r.frameRate ?? null,
    audioFormat: r.audioFormat ?? null,
    osRequirements: r.osRequirements ?? null,
    softwareDependencies: r.softwareDependencies ?? null,
    hardwareSpecs: r.hardwareSpecs ?? null,
    artistIntent: r.artistIntent ?? null,
    installationRequirements: r.installationRequirements ?? null,
    equipmentList: r.equipmentList ?? null,
    interactivityDescription: r.interactivityDescription ?? null,
    spaceRequirements: r.spaceRequirements ?? null,
    conditionReport: r.conditionReport ?? null,
    obsolescenceRisk: r.obsolescenceRisk ?? null,
    migrationHistory: r.migrationHistory ?? null,
    emulationStrategy: r.emulationStrategy ?? null,
    mediaLifeExpectancy: r.mediaLifeExpectancy ?? null,
    backupStorageLocation: r.backupStorageLocation ?? null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

function computeSha256FromBase64(base64: string): string {
  const buffer = Buffer.from(base64, "base64");
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function computeSha256FromString(str: string): string {
  return crypto.createHash("sha256").update(str, "utf8").digest("hex");
}

async function uploadToIPFS(
  data: Buffer | string,
  filename: string,
  isJson: boolean = false
): Promise<string | null> {
  const isValidAsciiToken = (s: string) => /^[\x21-\x7E]+$/.test(s);

  const rawJwt = process.env["PINATA_JWT"]?.replace(/\s+/g, "");
  const jwt = rawJwt && isValidAsciiToken(rawJwt) ? rawJwt : null;

  const apiKey = process.env["PINATA_API_KEY"]?.replace(/\s+/g, "");
  const secretKey = process.env["PINATA_SECRET_API_KEY"]?.replace(/\s+/g, "");

  const authHeaders: Record<string, string> = jwt
    ? { Authorization: `Bearer ${jwt}` }
    : apiKey && secretKey
    ? { pinata_api_key: apiKey, pinata_secret_api_key: secretKey }
    : {};

  if (!jwt && (!apiKey || !secretKey)) return null;

  const authMethod = jwt ? "jwt" : "apikey";
  logger.info(
    { authMethod, hasJwt: !!jwt, hasKey: !!apiKey, hasSecret: !!secretKey, file: filename },
    "Pinata upload attempt"
  );

  const { default: fetch } = await import("node-fetch");
  const FormData = (await import("form-data")).default;

  if (isJson) {
    const res = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
      method: "POST",
      headers: {
        ...authHeaders,
        "Content-Type": "application/json",
      },
      body: typeof data === "string" ? data : data.toString(),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      logger.warn({ status: res.status, file: filename, body: body.substring(0, 200) }, "Pinata JSON pin failed");
      return null;
    }
    const json = (await res.json()) as { IpfsHash: string };
    return json.IpfsHash;
  } else {
    const form = new FormData();
    form.append("file", data, filename);
    const res = await fetch(
      "https://api.pinata.cloud/pinning/pinFileToIPFS",
      {
        method: "POST",
        headers: {
          ...authHeaders,
          ...form.getHeaders(),
        },
        body: form,
      }
    );
    if (!res.ok) {
      logger.warn({ status: res.status, file: filename }, "Pinata file pin failed");
      return null;
    }
    const json = (await res.json()) as { IpfsHash: string };
    return json.IpfsHash;
  }
}

function buildLinkedArtMetadata(
  imageCid: string | null,
  sha256: string,
  details: {
    inventoryNumber: string;
    title: string;
    artist: string;
    dateDisplay: string;
    dateStart?: string | null;
    dateEnd?: string | null;
    classification?: string | null;
    medium?: string | null;
    dimensions?: string | null;
  }
) {
  const base: Record<string, unknown> = {
    "@context": "https://linked.art/ns/v1/linked-art.json",
    id: `https://museum-archive.org/object/${details.inventoryNumber}`,
    type: "HumanMadeObject",
    _label: details.title,
    classified_as: [
      {
        id: "http://vocab.getty.edu/aat/300133025",
        type: "Type",
        _label: details.classification ?? "Artwork",
      },
    ],
    identified_by: [
      {
        type: "Name",
        content: details.title,
        classified_as: [
          {
            id: "http://vocab.getty.edu/aat/300404670",
            type: "Type",
            _label: "Preferred Name",
          },
        ],
      },
      {
        type: "Identifier",
        content: details.inventoryNumber,
        classified_as: [
          {
            id: "http://vocab.getty.edu/aat/300312355",
            type: "Type",
            _label: "Inventory Number",
          },
        ],
      },
    ],
    produced_by: {
      type: "Production",
      timespan: {
        type: "TimeSpan",
        begin_of_the_begin: details.dateStart ?? null,
        end_of_the_end: details.dateEnd ?? null,
        _label: details.dateDisplay,
      },
      carried_out_by: [
        {
          type: "Person",
          _label: details.artist,
        },
      ],
    },
    digests: [
      {
        type: "Digest",
        value: sha256,
        classified_as: [
          {
            id: "http://vocab.getty.edu/aat/300448087",
            type: "Type",
            _label: "SHA-256",
          },
        ],
      },
    ],
  };

  if (details.medium) {
    base.made_of = [{ type: "Material", _label: details.medium }];
  }

  if (details.dimensions) {
    base.dimension = [
      {
        type: "Dimension",
        value: details.dimensions,
        classified_as: [
          {
            id: "http://vocab.getty.edu/aat/300055624",
            type: "Type",
            _label: "Dimensions",
          },
        ],
      },
    ];
  }

  if (imageCid) {
    base.representation = [
      {
        type: "VisualItem",
        digitally_shown_by: [
          {
            type: "DigitalObject",
            access_point: [
              {
                id: `https://gateway.pinata.cloud/ipfs/${imageCid}`,
                type: "DigitalObject",
              },
            ],
            format: "image/jpeg",
            identified_by: [
              {
                type: "Identifier",
                content: `ipfs://${imageCid}`,
                classified_as: [
                  {
                    id: "http://vocab.getty.edu/aat/300435704",
                    type: "Type",
                    _label: "IPFS CID",
                  },
                ],
              },
            ],
          },
        ],
      },
    ];
  }

  return base;
}

router.get("/stats/dashboard", async (req, res): Promise<void> => {
  try {
    const orgId = req.org?.id;
    const orgFilter = orgId ? eq(artifactsTable.orgId, orgId) : undefined;
    const orgLoanFilter = orgId ? eq(loansTable.orgId, orgId) : undefined;
    const orgCampaignFilter = orgId ? eq(fundraiserCampaignsTable.orgId, orgId) : undefined;

    const [
      [artifactStats],
      [provenanceStats],
      [loanStats],
      [campaignStats],
      [purchaseStats],
      classificationBreakdown,
      recentProvenance,
    ] = await Promise.all([
      db
        .select({
          totalArtifacts: sql<number>`count(*)::int`,
          minted: sql<number>`count(*) filter (where ${artifactsTable.tokenId} is not null and ${artifactsTable.visibility} = 'public')::int`,
          onLoan: sql<number>`count(*) filter (where ${artifactsTable.onLoan} = true and ${artifactsTable.visibility} = 'public')::int`,
          publicCount: sql<number>`count(*) filter (where ${artifactsTable.visibility} = 'public')::int`,
        })
        .from(artifactsTable)
        .where(orgFilter),
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(provenanceTable)
        .innerJoin(artifactsTable, and(
          eq(provenanceTable.artifactId, artifactsTable.id),
          eq(artifactsTable.visibility, sql`'public'`),
          ...(orgFilter ? [orgFilter] : []),
        )),
      db
        .select({
          totalLoans: sql<number>`count(*)::int`,
          activeLoans: sql<number>`count(*) filter (where ${loansTable.status} = 'active')::int`,
        })
        .from(loansTable)
        .where(orgLoanFilter),
      db
        .select({
          totalCampaigns: sql<number>`count(*)::int`,
          totalEditionsSold: sql<number>`coalesce(sum(${fundraiserCampaignsTable.soldCount}), 0)::int`,
        })
        .from(fundraiserCampaignsTable)
        .where(orgCampaignFilter),
      db
        .select({ totalPurchases: sql<number>`count(*)::int` })
        .from(fundraiserPurchasesTable),
      db
        .select({
          classification: artifactsTable.classification,
          count: sql<number>`count(*)::int`,
        })
        .from(artifactsTable)
        .where(orgFilter ? and(eq(artifactsTable.visibility, "public"), orgFilter) : eq(artifactsTable.visibility, "public"))
        .groupBy(artifactsTable.classification)
        .orderBy(desc(sql`count(*)`)),
      db
        .select({
          id: provenanceTable.id,
          eventType: provenanceTable.eventType,
          description: provenanceTable.description,
          createdAt: provenanceTable.createdAt,
          artifactId: provenanceTable.artifactId,
          artifactTitle: artifactsTable.title,
        })
        .from(provenanceTable)
        .innerJoin(artifactsTable, and(
          eq(provenanceTable.artifactId, artifactsTable.id),
          eq(artifactsTable.visibility, sql`'public'`),
          ...(orgFilter ? [orgFilter] : []),
        ))
        .orderBy(desc(provenanceTable.createdAt))
        .limit(10),
    ]);

    res.json({
      artifacts: {
        total: artifactStats.totalArtifacts,
        public: artifactStats.publicCount,
        minted: artifactStats.minted,
        onLoan: artifactStats.onLoan,
        unminted: artifactStats.publicCount - artifactStats.minted,
      },
      provenance: {
        totalEvents: provenanceStats.total,
      },
      loans: {
        total: loanStats.totalLoans,
        active: loanStats.activeLoans,
        concluded: loanStats.totalLoans - loanStats.activeLoans,
      },
      fundraising: {
        campaigns: campaignStats.totalCampaigns,
        editionsSold: campaignStats.totalEditionsSold,
        purchases: purchaseStats.totalPurchases,
      },
      classificationBreakdown,
      recentProvenance: recentProvenance.map((e) => ({
        id: e.id,
        eventType: e.eventType,
        description: e.description,
        createdAt: e.createdAt,
        artifactId: e.artifactId,
        artifactTitle: e.artifactTitle,
      })),
    });
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error fetching dashboard stats");
  }
});

router.get("/artifacts", async (req, res): Promise<void> => {
  try {
    const query = ListArtifactsQueryParams.parse(req.query);

    // Curator check: per-org key takes priority, then JWT role, then global key
    const explicitKey = req.headers["x-curator-key"] as string | undefined;
    const bearerToken = (req.headers["authorization"] as string | undefined)?.replace(/^Bearer\s+/i, "");
    const providedKey = explicitKey ?? bearerToken;
    let isCurator: boolean;
    if (req.org) {
      isCurator = providedKey === req.org.curatorKey;
      // Also accept JWT tokens whose role is curator or admin for the same org
      if (!isCurator && bearerToken) {
        const jwtPayload = verifyUserToken(bearerToken);
        if (jwtPayload && jwtPayload.orgId === req.org.id &&
            (jwtPayload.role === "curator" || jwtPayload.role === "admin")) {
          isCurator = true;
        }
      }
    } else {
      const curatorApiKey = process.env["CURATOR_API_KEY"];
      isCurator = !curatorApiKey || providedKey === curatorApiKey;
    }

    const filters = [];
    if (req.org) filters.push(eq(artifactsTable.orgId, req.org.id));
    if (!isCurator) filters.push(eq(artifactsTable.visibility, "public"));
    if (query.status === "on_loan") filters.push(eq(artifactsTable.onLoan, true));
    if (query.status === "available") filters.push(eq(artifactsTable.onLoan, false));
    if (query.classification) filters.push(ilike(artifactsTable.classification, query.classification));
    if (query.search) {
      const term = `%${query.search}%`;
      filters.push(
        or(
          ilike(artifactsTable.title, term),
          ilike(artifactsTable.artist, term),
          ilike(artifactsTable.inventoryNumber, term),
        )!,
      );
    }

    const limit = query.limit;
    const offset = (query.page - 1) * limit;

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(artifactsTable)
      .where(filters.length ? and(...filters) : undefined);

    const rows = await db
      .select()
      .from(artifactsTable)
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(artifactsTable.createdAt)
      .limit(limit)
      .offset(offset);

    const mapped = rows.map(mapArtifact);

    res.json({ artifacts: mapped, total: count, page: query.page, limit, totalPages: Math.ceil(count / limit) });
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error listing artifacts");
  }
});

router.post("/artifacts/ingest", async (req, res): Promise<void> => {
  try {
    if (!validateImageBase64(req.body?.imageBase64, res)) return;
    const body = IngestArtifactBody.parse(req.body);
    const ipfsEnabled = !!(
      process.env["PINATA_JWT"] ||
      (process.env["PINATA_API_KEY"] && process.env["PINATA_SECRET_API_KEY"])
    );

    let sha256Hash: string;
    let imageCid: string | null = null;

    if (body.imageBase64) {
      sha256Hash = computeSha256FromBase64(body.imageBase64);
      if (ipfsEnabled) {
        const imgBuffer = Buffer.from(body.imageBase64, "base64");
        imageCid = await uploadToIPFS(imgBuffer, "artwork.jpg");
      }
    } else if (body.imageUrl) {
      sha256Hash = computeSha256FromString(body.imageUrl);
      if (ipfsEnabled) {
        const { default: fetch } = await import("node-fetch");
        const controller = new AbortController();
        const fetchTimeout = setTimeout(() => controller.abort(), 15_000);
        try {
          const imgRes = await fetch(body.imageUrl, { signal: controller.signal as AbortSignal });
          if (imgRes.ok) {
            const imgBuffer = Buffer.from(await imgRes.arrayBuffer());
            imageCid = await uploadToIPFS(imgBuffer, "artwork.jpg");
          } else {
            logger.warn({ url: body.imageUrl, status: imgRes.status }, "Image URL fetch failed");
          }
        } catch (fetchErr) {
          logger.warn({ url: body.imageUrl, err: fetchErr }, "Image URL fetch timed out or errored");
        } finally {
          clearTimeout(fetchTimeout);
        }
      }
    } else {
      sha256Hash = computeSha256FromString(
        JSON.stringify({ ...body, ts: Date.now() })
      );
    }

    const metadata = buildLinkedArtMetadata(imageCid, sha256Hash, body);

    let metadataCid = `bafkreidemo${sha256Hash.substring(0, 20)}`;
    if (ipfsEnabled) {
      const uploaded = await uploadToIPFS(
        JSON.stringify(metadata),
        "metadata.json",
        true
      );
      req.log.info(
        { uploaded: uploaded?.substring(0, 20) ?? null, ipfsEnabled },
        "IPFS upload result"
      );
      if (uploaded) metadataCid = uploaded;
    }

    const tokenUri = `ipfs://${metadataCid}`;
    const isDemo = metadataCid.startsWith("bafkreidemo");

    req.log.info(
      { metadataCid: metadataCid.substring(0, 30), isDemo },
      "Ingest complete"
    );

    res.json({
      sha256Hash,
      imageCid,
      metadataCid,
      tokenUri,
      linkedArtMetadata: metadata,
      ipfsEnabled,
    });
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error ingesting artifact");
  }
});

router.post("/artifacts", async (req, res): Promise<void> => {
  try {
    const body = CreateArtifactBody.parse(req.body);
    const [artifact] = await db
      .insert(artifactsTable)
      .values({
        orgId: req.org?.id ?? null,
        inventoryNumber: body.inventoryNumber,
        title: body.title,
        artist: body.artist,
        dateDisplay: body.dateDisplay,
        dateStart: body.dateStart ?? undefined,
        dateEnd: body.dateEnd ?? undefined,
        classification: body.classification,
        medium: body.medium ?? undefined,
        dimensions: body.dimensions ?? undefined,
        description: body.description ?? undefined,
        imageUrl: body.imageUrl ?? undefined,
        sha256Hash: body.sha256Hash ?? undefined,
        imageCid: body.imageCid ?? undefined,
        metadataCid: body.metadataCid ?? undefined,
        visibility: body.visibility ?? "public",
        accessionDate: body.accessionDate ?? undefined,
        acquisitionMethod: body.acquisitionMethod ?? undefined,
        donorSource: body.donorSource ?? undefined,
        creditLine: body.creditLine ?? undefined,
        copyrightStatus: body.copyrightStatus ?? undefined,
        licensingAgreements: body.licensingAgreements ?? undefined,
        masterFileFormat: body.masterFileFormat ?? undefined,
        codecBitrate: body.codecBitrate ?? undefined,
        resolutionAspectRatio: body.resolutionAspectRatio ?? undefined,
        frameRate: body.frameRate ?? undefined,
        audioFormat: body.audioFormat ?? undefined,
        osRequirements: body.osRequirements ?? undefined,
        softwareDependencies: body.softwareDependencies ?? undefined,
        hardwareSpecs: body.hardwareSpecs ?? undefined,
        artistIntent: body.artistIntent ?? undefined,
        installationRequirements: body.installationRequirements ?? undefined,
        equipmentList: body.equipmentList ?? undefined,
        interactivityDescription: body.interactivityDescription ?? undefined,
        spaceRequirements: body.spaceRequirements ?? undefined,
        conditionReport: body.conditionReport ?? undefined,
        obsolescenceRisk: body.obsolescenceRisk ?? undefined,
        migrationHistory: body.migrationHistory ?? undefined,
        emulationStrategy: body.emulationStrategy ?? undefined,
        mediaLifeExpectancy: body.mediaLifeExpectancy ?? undefined,
        backupStorageLocation: body.backupStorageLocation ?? undefined,
      })
      .returning();

    await db.insert(provenanceTable).values({
      artifactId: artifact.id,
      eventType: "ARCHIVED",
      description: `Artwork "${artifact.title}" registered in the archive by curator.`,
    });

    res.status(201).json(mapArtifact(artifact));
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error creating artifact");
  }
});

const VALID_CLASSIFICATIONS = new Set([
  "Painting", "Sculpture", "Photography", "Artifact", "Textile", "Print",
  "Drawing", "Video", "Software", "Interactive Installation", "New Media",
  "Performance Documentation", "Other",
]);

function parseServerCsv(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return [];

  const parseRow = (line: string): string[] => {
    const fields: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]!;
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
        else { inQuotes = !inQuotes; }
      } else if (ch === ',' && !inQuotes) {
        fields.push(cur.trim());
        cur = "";
      } else { cur += ch; }
    }
    fields.push(cur.trim());
    return fields;
  };

  const headers = parseRow(lines[0]!).map(h => h.trim());
  return lines.slice(1).filter(l => l.trim()).map(line => {
    const values = parseRow(line);
    return Object.fromEntries(headers.map((h, i) => [h, values[i]?.trim() ?? ""]));
  });
}

function nvl(raw: Record<string, string>, key: string): string | null {
  return raw[key] || null;
}

function validateCsvRowData(raw: Record<string, string>, rowNum: number) {
  const errors: string[] = [];
  if (!raw["inventoryNumber"]) errors.push("inventoryNumber is required");
  if (!raw["title"]) errors.push("title is required");
  if (!raw["artist"]) errors.push("artist is required");
  if (!raw["dateDisplay"]) errors.push("dateDisplay is required");
  const classification = raw["classification"] || "";
  if (!classification) {
    errors.push("classification is required");
  } else if (!VALID_CLASSIFICATIONS.has(classification)) {
    errors.push(`classification must be one of: ${[...VALID_CLASSIFICATIONS].join(", ")}`);
  }
  return {
    rowNum,
    inventoryNumber: raw["inventoryNumber"] ?? "",
    title: raw["title"] ?? "",
    artist: raw["artist"] ?? "",
    dateDisplay: raw["dateDisplay"] ?? "",
    classification: raw["classification"] ?? "",
    medium: nvl(raw, "medium"),
    dimensions: nvl(raw, "dimensions"),
    description: nvl(raw, "description"),
    dateStart: nvl(raw, "dateStart"),
    dateEnd: nvl(raw, "dateEnd"),
    imageUrl: nvl(raw, "imageUrl"),
    accessionDate: nvl(raw, "accessionDate"),
    acquisitionMethod: nvl(raw, "acquisitionMethod"),
    donorSource: nvl(raw, "donorSource"),
    creditLine: nvl(raw, "creditLine"),
    copyrightStatus: nvl(raw, "copyrightStatus"),
    licensingAgreements: nvl(raw, "licensingAgreements"),
    masterFileFormat: nvl(raw, "masterFileFormat"),
    codecBitrate: nvl(raw, "codecBitrate"),
    resolutionAspectRatio: nvl(raw, "resolutionAspectRatio"),
    frameRate: nvl(raw, "frameRate"),
    audioFormat: nvl(raw, "audioFormat"),
    osRequirements: nvl(raw, "osRequirements"),
    softwareDependencies: nvl(raw, "softwareDependencies"),
    hardwareSpecs: nvl(raw, "hardwareSpecs"),
    artistIntent: nvl(raw, "artistIntent"),
    installationRequirements: nvl(raw, "installationRequirements"),
    equipmentList: nvl(raw, "equipmentList"),
    interactivityDescription: nvl(raw, "interactivityDescription"),
    spaceRequirements: nvl(raw, "spaceRequirements"),
    conditionReport: nvl(raw, "conditionReport"),
    obsolescenceRisk: nvl(raw, "obsolescenceRisk"),
    migrationHistory: nvl(raw, "migrationHistory"),
    emulationStrategy: nvl(raw, "emulationStrategy"),
    mediaLifeExpectancy: nvl(raw, "mediaLifeExpectancy"),
    backupStorageLocation: nvl(raw, "backupStorageLocation"),
    errors,
  };
}

router.post("/artifacts/validate-csv", async (req, res): Promise<void> => {
  try {
    const { csvText } = ValidateCsvBody.parse(req.body);
    const rawRows = parseServerCsv(csvText);
    if (!rawRows.length) {
      return void res.status(400).json({ error: "CSV has no data rows. Ensure the file has a header row and at least one data row." });
    }
    if (rawRows.length > 500) {
      return void res.status(400).json({ error: "CSV exceeds 500 row limit." });
    }

    const validatedRows = rawRows.map((r, i) => validateCsvRowData(r, i + 2));

    const inventoryNumbers = validatedRows
      .filter(r => r.inventoryNumber)
      .map(r => r.inventoryNumber);

    const inBatchDuplicates = new Set<string>();
    const seen = new Set<string>();
    for (const inv of inventoryNumbers) {
      if (seen.has(inv)) inBatchDuplicates.add(inv);
      seen.add(inv);
    }

    let existingInvNums = new Set<string>();
    if (inventoryNumbers.length > 0) {
      const existing = await db
        .select({ inventoryNumber: artifactsTable.inventoryNumber })
        .from(artifactsTable)
        .where(inArray(artifactsTable.inventoryNumber, inventoryNumbers));
      existingInvNums = new Set(existing.map(e => e.inventoryNumber));
    }

    const rows = validatedRows.map(r => {
      const extraErrors = [...r.errors];
      if (r.inventoryNumber && inBatchDuplicates.has(r.inventoryNumber)) {
        extraErrors.push(`Duplicate inventory number within batch: ${r.inventoryNumber}`);
      }
      if (r.inventoryNumber && existingInvNums.has(r.inventoryNumber)) {
        extraErrors.push(`Inventory number already exists in the archive: ${r.inventoryNumber}`);
      }
      return { ...r, errors: extraErrors };
    });

    const validCount = rows.filter(r => r.errors.length === 0).length;
    const invalidCount = rows.filter(r => r.errors.length > 0).length;

    return void res.json({ rows, validCount, invalidCount, hasErrors: invalidCount > 0 });
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error validating CSV");
  }
});

router.post("/artifacts/bulk", async (req, res): Promise<void> => {
  try {
    const { rows } = BulkCreateArtifactsBody.parse(req.body);

    const preErrors: Array<{ row: number; inventoryNumber: string; error: string }> = [];

    const batchInventoryNums = rows.map(r => r.inventoryNumber);
    const batchDuplicates = new Set<string>();
    const seen = new Set<string>();
    for (const inv of batchInventoryNums) {
      if (seen.has(inv)) batchDuplicates.add(inv);
      seen.add(inv);
    }

    const orgFilter = req.org ? eq(artifactsTable.orgId, req.org.id) : undefined;
    const existing = await db
      .select({ inventoryNumber: artifactsTable.inventoryNumber })
      .from(artifactsTable)
      .where(orgFilter
        ? and(orgFilter, inArray(artifactsTable.inventoryNumber, batchInventoryNums))
        : inArray(artifactsTable.inventoryNumber, batchInventoryNums));
    const existingSet = new Set(existing.map(e => e.inventoryNumber));

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      const csvRowNum = i + 2;
      if (!row.inventoryNumber || !row.title || !row.artist || !row.dateDisplay || !row.classification) {
        preErrors.push({ row: csvRowNum, inventoryNumber: row.inventoryNumber || "", error: "Missing required field(s): inventoryNumber, title, artist, dateDisplay, or classification" });
      } else if (!VALID_CLASSIFICATIONS.has(row.classification)) {
        preErrors.push({ row: csvRowNum, inventoryNumber: row.inventoryNumber, error: `Invalid classification: ${row.classification}` });
      } else if (batchDuplicates.has(row.inventoryNumber)) {
        preErrors.push({ row: csvRowNum, inventoryNumber: row.inventoryNumber, error: `Duplicate inventory number within batch: ${row.inventoryNumber}` });
      } else if (existingSet.has(row.inventoryNumber)) {
        preErrors.push({ row: csvRowNum, inventoryNumber: row.inventoryNumber, error: `Inventory number already exists in the archive: ${row.inventoryNumber}` });
      }
    }

    if (preErrors.length > 0) {
      return void res.status(409).json({ succeeded: 0, failed: preErrors.length, errors: preErrors });
    }

    let succeeded = 0;
    await db.transaction(async (tx) => {
      for (const row of rows) {
        const [artifact] = await tx
          .insert(artifactsTable)
          .values({
            orgId: req.org?.id ?? null,
            inventoryNumber: row.inventoryNumber,
            title: row.title,
            artist: row.artist,
            dateDisplay: row.dateDisplay,
            dateStart: row.dateStart ?? undefined,
            dateEnd: row.dateEnd ?? undefined,
            classification: row.classification,
            medium: row.medium ?? undefined,
            dimensions: row.dimensions ?? undefined,
            description: row.description ?? undefined,
            imageUrl: row.imageUrl ?? undefined,
            accessionDate: row.accessionDate ?? undefined,
            acquisitionMethod: row.acquisitionMethod ?? undefined,
            donorSource: row.donorSource ?? undefined,
            creditLine: row.creditLine ?? undefined,
            copyrightStatus: row.copyrightStatus ?? undefined,
            licensingAgreements: row.licensingAgreements ?? undefined,
            masterFileFormat: row.masterFileFormat ?? undefined,
            codecBitrate: row.codecBitrate ?? undefined,
            resolutionAspectRatio: row.resolutionAspectRatio ?? undefined,
            frameRate: row.frameRate ?? undefined,
            audioFormat: row.audioFormat ?? undefined,
            osRequirements: row.osRequirements ?? undefined,
            softwareDependencies: row.softwareDependencies ?? undefined,
            hardwareSpecs: row.hardwareSpecs ?? undefined,
            artistIntent: row.artistIntent ?? undefined,
            installationRequirements: row.installationRequirements ?? undefined,
            equipmentList: row.equipmentList ?? undefined,
            interactivityDescription: row.interactivityDescription ?? undefined,
            spaceRequirements: row.spaceRequirements ?? undefined,
            conditionReport: row.conditionReport ?? undefined,
            obsolescenceRisk: row.obsolescenceRisk ?? undefined,
            migrationHistory: row.migrationHistory ?? undefined,
            emulationStrategy: row.emulationStrategy ?? undefined,
            mediaLifeExpectancy: row.mediaLifeExpectancy ?? undefined,
            backupStorageLocation: row.backupStorageLocation ?? undefined,
          })
          .returning();

        await tx.insert(provenanceTable).values({
          artifactId: artifact!.id,
          eventType: "ARCHIVED",
          description: `Artwork "${artifact!.title}" registered via bulk CSV import.`,
        });

        succeeded++;
      }
    });

    res.json({ succeeded, failed: 0, errors: [] });
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error bulk importing artifacts");
  }
});

router.get("/artifacts/:id", async (req, res): Promise<void> => {
  try {
    const id = parseIntParam(req.params["id"], res);
    if (id === null) return;
    const [artifact] = await db
      .select()
      .from(artifactsTable)
      .where(eq(artifactsTable.id, id));

    if (!artifact) {
      return void res.status(404).json({ error: "Artifact not found" });
    }

    res.json(mapArtifact(artifact));
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error getting artifact");
  }
});

router.put("/artifacts/:id", async (req, res): Promise<void> => {
  try {
    const id = parseIntParam(req.params["id"], res);
    if (id === null) return;
    const body = UpdateArtifactBody.parse(req.body);

    const existing = await db
      .select()
      .from(artifactsTable)
      .where(eq(artifactsTable.id, id));
    if (!existing.length) {
      return void res.status(404).json({ error: "Artifact not found" });
    }

    const updateData: Partial<typeof artifactsTable.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (body.title !== undefined) updateData.title = body.title;
    if (body.artist !== undefined) updateData.artist = body.artist;
    if (body.dateDisplay !== undefined) updateData.dateDisplay = body.dateDisplay;
    if (body.dateStart !== undefined) updateData.dateStart = body.dateStart ?? undefined;
    if (body.dateEnd !== undefined) updateData.dateEnd = body.dateEnd ?? undefined;
    if (body.classification !== undefined) updateData.classification = body.classification;
    if (body.medium !== undefined) updateData.medium = body.medium ?? undefined;
    if (body.dimensions !== undefined) updateData.dimensions = body.dimensions ?? undefined;
    if (body.description !== undefined) updateData.description = body.description ?? undefined;
    if (body.metadataCid != null) updateData.metadataCid = body.metadataCid;
    if (body.tokenId !== undefined) updateData.tokenId = body.tokenId ?? undefined;
    if (body.contractAddress !== undefined) updateData.contractAddress = body.contractAddress ?? undefined;
    if (body.onLoan !== undefined) updateData.onLoan = body.onLoan;
    if (body.imageUrl !== undefined) updateData.imageUrl = body.imageUrl ?? undefined;
    if (body.accessionDate !== undefined) updateData.accessionDate = body.accessionDate ?? undefined;
    if (body.acquisitionMethod !== undefined) updateData.acquisitionMethod = body.acquisitionMethod ?? undefined;
    if (body.donorSource !== undefined) updateData.donorSource = body.donorSource ?? undefined;
    if (body.creditLine !== undefined) updateData.creditLine = body.creditLine ?? undefined;
    if (body.copyrightStatus !== undefined) updateData.copyrightStatus = body.copyrightStatus ?? undefined;
    if (body.licensingAgreements !== undefined) updateData.licensingAgreements = body.licensingAgreements ?? undefined;
    if (body.masterFileFormat !== undefined) updateData.masterFileFormat = body.masterFileFormat ?? undefined;
    if (body.codecBitrate !== undefined) updateData.codecBitrate = body.codecBitrate ?? undefined;
    if (body.resolutionAspectRatio !== undefined) updateData.resolutionAspectRatio = body.resolutionAspectRatio ?? undefined;
    if (body.frameRate !== undefined) updateData.frameRate = body.frameRate ?? undefined;
    if (body.audioFormat !== undefined) updateData.audioFormat = body.audioFormat ?? undefined;
    if (body.osRequirements !== undefined) updateData.osRequirements = body.osRequirements ?? undefined;
    if (body.softwareDependencies !== undefined) updateData.softwareDependencies = body.softwareDependencies ?? undefined;
    if (body.hardwareSpecs !== undefined) updateData.hardwareSpecs = body.hardwareSpecs ?? undefined;
    if (body.artistIntent !== undefined) updateData.artistIntent = body.artistIntent ?? undefined;
    if (body.installationRequirements !== undefined) updateData.installationRequirements = body.installationRequirements ?? undefined;
    if (body.equipmentList !== undefined) updateData.equipmentList = body.equipmentList ?? undefined;
    if (body.interactivityDescription !== undefined) updateData.interactivityDescription = body.interactivityDescription ?? undefined;
    if (body.spaceRequirements !== undefined) updateData.spaceRequirements = body.spaceRequirements ?? undefined;
    if (body.conditionReport !== undefined) updateData.conditionReport = body.conditionReport ?? undefined;
    if (body.obsolescenceRisk !== undefined) updateData.obsolescenceRisk = body.obsolescenceRisk ?? undefined;
    if (body.migrationHistory !== undefined) updateData.migrationHistory = body.migrationHistory ?? undefined;
    if (body.emulationStrategy !== undefined) updateData.emulationStrategy = body.emulationStrategy ?? undefined;
    if (body.mediaLifeExpectancy !== undefined) updateData.mediaLifeExpectancy = body.mediaLifeExpectancy ?? undefined;
    if (body.backupStorageLocation !== undefined) updateData.backupStorageLocation = body.backupStorageLocation ?? undefined;
    if (body.visibility !== undefined) updateData.visibility = body.visibility;

    const [updated] = await db
      .update(artifactsTable)
      .set(updateData)
      .where(eq(artifactsTable.id, id))
      .returning();

    const curatorialFieldsChanged =
      body.title !== undefined ||
      body.artist !== undefined ||
      body.dateDisplay !== undefined ||
      body.dateStart !== undefined ||
      body.dateEnd !== undefined ||
      body.classification !== undefined ||
      body.medium !== undefined ||
      body.dimensions !== undefined ||
      body.description !== undefined ||
      body.metadataCid !== undefined;

    if (curatorialFieldsChanged) {
      await db.insert(provenanceTable).values({
        artifactId: id,
        eventType: "METADATA_UPDATED",
        description: `Metadata updated for "${updated.title}".`,
        ipfsCid: body.metadataCid ?? undefined,
      });
    }

    res.json(mapArtifact(updated));
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error updating artifact");
  }
});

router.post("/artifacts/:id/provenance", async (req, res): Promise<void> => {
  try {
    const id = parseIntParam(req.params["id"], res);
    if (id === null) return;

    const body = req.body as {
      eventType?: string;
      description?: string;
      txHash?: string;
      fromAddress?: string;
      tokenId?: number;
      contractAddress?: string;
    };

    if (!body.eventType || typeof body.eventType !== "string") {
      return void res.status(400).json({ error: "eventType is required" });
    }
    if (!ALLOWED_PROVENANCE_EVENTS.has(body.eventType)) {
      return void res.status(400).json({ error: `eventType must be one of: ${[...ALLOWED_PROVENANCE_EVENTS].join(", ")}` });
    }
    if (!body.description || typeof body.description !== "string") {
      return void res.status(400).json({ error: "description is required" });
    }
    if (body.description.length > 1000) {
      return void res.status(400).json({ error: "description must be 1000 characters or less" });
    }
    if (body.txHash !== undefined && !TX_HASH_RE.test(body.txHash)) {
      return void res.status(400).json({ error: "txHash must be a valid 0x-prefixed 64-hex-char string" });
    }
    if (body.tokenId !== undefined && (!Number.isInteger(body.tokenId) || body.tokenId <= 0)) {
      return void res.status(400).json({ error: "tokenId must be a positive integer" });
    }

    if (body.tokenId !== undefined || body.contractAddress !== undefined) {
      await db
        .update(artifactsTable)
        .set({
          ...(body.tokenId !== undefined ? { tokenId: body.tokenId } : {}),
          ...(body.contractAddress !== undefined ? { contractAddress: body.contractAddress } : {}),
          updatedAt: new Date(),
        })
        .where(eq(artifactsTable.id, id));
    }

    const [event] = await db
      .insert(provenanceTable)
      .values({
        artifactId: id,
        eventType: body.eventType,
        description: body.description,
        txHash: body.txHash ?? undefined,
        fromAddress: body.fromAddress ?? undefined,
      })
      .returning();

    return void res.status(201).json({ id: event.id, eventType: event.eventType });
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error recording provenance event");
  }
});

router.get("/artifacts/:id/provenance", async (req, res): Promise<void> => {
  try {
    const id = parseIntParam(req.params["id"], res);
    if (id === null) return;
    const existing = await db
      .select()
      .from(artifactsTable)
      .where(eq(artifactsTable.id, id));
    if (!existing.length) {
      return void res.status(404).json({ error: "Artifact not found" });
    }

    const events = await db
      .select()
      .from(provenanceTable)
      .where(eq(provenanceTable.artifactId, id))
      .orderBy(provenanceTable.createdAt);

    const mapped = events.map((e) => ({
      id: e.id,
      artifactId: e.artifactId,
      eventType: e.eventType,
      description: e.description,
      fromAddress: e.fromAddress ?? null,
      toAddress: e.toAddress ?? null,
      txHash: e.txHash ?? null,
      blockNumber: e.blockNumber ?? null,
      ipfsCid: e.ipfsCid ?? null,
      createdAt: e.createdAt.toISOString(),
    }));

    res.json({ events: mapped, total: mapped.length });
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error getting provenance");
  }
});

const MUSEUM_CONTRACT_ADDRESS = "0x5F03fF6625e805774cAa2991d4ecE13A9fD72b56" as const;

const MUSEUM_ABI = [
  {
    name: "archiveArtifact",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "ipfsTokenURI", type: "string" },
      { name: "inventoryNumber", type: "string" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "ArtifactArchived",
    type: "event",
    inputs: [
      { name: "tokenId", type: "uint256", indexed: true },
      { name: "inventoryNumber", type: "string", indexed: false },
      { name: "tokenURI", type: "string", indexed: false },
      { name: "archivist", type: "address", indexed: true },
    ],
  },
] as const;

router.post("/artifacts/:id/relay-mint", async (req, res): Promise<void> => {
  try {
    const id = parseIntParam(req.params["id"], res);
    if (id === null) return;

    const rawKey = process.env["DEPLOYER_PRIVATE_KEY"] ?? "";
    const rpcUrl = process.env["POLYGON_AMOY_RPC"] ?? "https://rpc-amoy.polygon.technology";

    // Normalize: strip all whitespace, strip leading 0x if present, lowercase
    const normalizedKey = rawKey.replace(/\s+/g, "").replace(/^0x/i, "").toLowerCase();
    const isValidPrivateKey = /^[0-9a-f]{64}$/.test(normalizedKey);

    req.log.info(
      { hasKey: !!rawKey, rawLen: rawKey.length, normalizedLen: normalizedKey.length, isValid: isValidPrivateKey },
      "relay-mint private key check"
    );

    if (!rawKey) {
      return void res.status(503).json({ error: "Server relay not configured (missing DEPLOYER_PRIVATE_KEY)" });
    }
    if (!isValidPrivateKey) {
      req.log.warn({ normalizedKey: normalizedKey.substring(0, 8) + "…" }, "DEPLOYER_PRIVATE_KEY is not valid hex-64");
      return void res.status(503).json({ error: "Server relay not configured (DEPLOYER_PRIVATE_KEY must be 64 hex characters, without 0x prefix)" });
    }

    const [artifact] = await db
      .select()
      .from(artifactsTable)
      .where(eq(artifactsTable.id, id));

    if (!artifact) {
      return void res.status(404).json({ error: "Artifact not found" });
    }
    if (artifact.tokenId) {
      return void res.status(409).json({ error: "Artifact is already minted", tokenId: artifact.tokenId });
    }
    if (!artifact.metadataCid || artifact.metadataCid.startsWith("bafkreidemo")) {
      return void res.status(422).json({ error: "Artifact has no real IPFS metadata CID. Run ingest first." });
    }

    const { createWalletClient, createPublicClient, http: viemHttp, parseEventLogs } = await import("viem");
    const { privateKeyToAccount } = await import("viem/accounts");
    const { polygonAmoy } = await import("viem/chains");

    const account = privateKeyToAccount(`0x${normalizedKey}` as `0x${string}`);
    const publicClient = createPublicClient({ chain: polygonAmoy, transport: viemHttp(rpcUrl) });
    const walletClient = createWalletClient({ account, chain: polygonAmoy, transport: viemHttp(rpcUrl) });

    const tokenUri = `ipfs://${artifact.metadataCid}`;

    const txHash = await walletClient.writeContract({
      address: MUSEUM_CONTRACT_ADDRESS,
      abi: MUSEUM_ABI,
      functionName: "archiveArtifact",
      args: [tokenUri, artifact.inventoryNumber],
    });

    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash, confirmations: 1 });

    let extractedTokenId: number | null = null;
    for (const log of receipt.logs) {
      if (log.address.toLowerCase() === MUSEUM_CONTRACT_ADDRESS.toLowerCase() && log.topics.length >= 2) {
        extractedTokenId = Number(BigInt(log.topics[1]!));
        break;
      }
    }

    await db
      .update(artifactsTable)
      .set({
        tokenId: extractedTokenId ?? undefined,
        contractAddress: MUSEUM_CONTRACT_ADDRESS,
        updatedAt: new Date(),
      })
      .where(eq(artifactsTable.id, id));

    await db.insert(provenanceTable).values({
      artifactId: id,
      eventType: "MINTED",
      description: `ERC-721 token minted on Polygon Amoy via gasless server relay. Inventory: ${artifact.inventoryNumber}${extractedTokenId ? ` → Token #${extractedTokenId}` : ""}.`,
      txHash,
      fromAddress: account.address,
    });

    res.status(201).json({
      txHash,
      tokenId: extractedTokenId,
      contractAddress: MUSEUM_CONTRACT_ADDRESS,
      explorerUrl: `https://amoy.polygonscan.com/tx/${txHash}`,
    });
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error relaying mint transaction");
  }
});

router.delete("/artifacts/:id", async (req, res): Promise<void> => {
  try {
    const id = parseIntParam(req.params["id"], res);
    if (id === null) return;
    await db.delete(provenanceTable).where(eq(provenanceTable.artifactId, id));
    await db.delete(loansTable).where(eq(loansTable.artifactId, id));
    const deleted = await db
      .delete(artifactsTable)
      .where(eq(artifactsTable.id, id))
      .returning({ id: artifactsTable.id });
    if (deleted.length === 0) return void res.status(404).json({ error: "Artifact not found" });
    res.status(204).end();
  } catch (err) {
    return void handleRouteError(err, res, req.log, "Error deleting artifact");
  }
});

export default router;
