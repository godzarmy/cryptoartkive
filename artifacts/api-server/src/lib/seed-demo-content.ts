import { db } from "@workspace/db";
import {
  artifactsTable,
  loansTable,
  provenanceTable,
  fundraiserCampaignsTable,
} from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { organizationsTable } from "@workspace/db/schema";
import { logger } from "./logger";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function addDays(base: string, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0]!;
}

const TODAY = "2026-04-01";

// ─── Artifact data ─────────────────────────────────────────────────────────────

const DEMO_ARTIFACTS = [
  {
    inventoryNumber: "DEMO-001",
    title: "The Garden at Twilight",
    artist: "Eleanor Voss",
    dateDisplay: "1923",
    dateStart: "1923",
    dateEnd: "1923",
    classification: "Paintings",
    medium: "Oil on canvas",
    dimensions: "121.9 × 91.4 cm (48 × 36 in.)",
    description:
      "A luminous evocation of a walled garden at dusk, notable for its layered impasto technique and the artist's characteristic handling of dying light across foliage. Acquired from the estate of Sir Henry Ashworth, 1971.",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg/402px-Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg",
    accessionDate: "1971-03-14",
    acquisitionMethod: "Bequest",
    creditLine: "Bequest of Sir Henry Ashworth, 1971",
    copyrightStatus: "Public Domain",
    visibility: "public" as const,
    onLoan: true,
  },
  {
    inventoryNumber: "DEMO-002",
    title: "Silicon Dreams #4",
    artist: "Marcus Okafor",
    dateDisplay: "2019",
    dateStart: "2019",
    dateEnd: "2019",
    classification: "Digital Media",
    medium: "Generative algorithm, archival pigment print, 1/5",
    dimensions: "200 × 150 cm",
    description:
      "Fourth work in Okafor's series exploring the visual topology of machine-learning latent spaces. The algorithm was trained on 40,000 botanical illustrations from the 18th century; each output is unique. Purchased directly from the artist's studio.",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Cliff_walking_in_the_Grand_Canyon.jpg/640px-Cliff_walking_in_the_Grand_Canyon.jpg",
    accessionDate: "2020-06-01",
    acquisitionMethod: "Purchase",
    creditLine: "Museum Purchase Fund, 2020",
    copyrightStatus: "All Rights Reserved",
    masterFileFormat: "TIFF 16-bit",
    resolutionAspectRatio: "14400 × 10800 px, 4:3",
    visibility: "public" as const,
  },
  {
    inventoryNumber: "DEMO-003",
    title: "Vessel Series III — Storm",
    artist: "Yuki Tanaka",
    dateDisplay: "2007",
    dateStart: "2007",
    dateEnd: "2007",
    classification: "Sculpture",
    medium: "Glazed stoneware",
    dimensions: "Height 62 cm, diameter 38 cm",
    description:
      "Part of Tanaka's 'Vessel Series' exploring atmospheric states through ceramic form. The iron-rich glaze produces unpredictable swirling patterns during firing — no two pieces are identical. This work references the colour palette of storm clouds over the Sea of Japan.",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Soldier_from_the_Terracotta_Army_crop.jpg/440px-Soldier_from_the_Terracotta_Army_crop.jpg",
    accessionDate: "2009-11-20",
    acquisitionMethod: "Gift",
    donorSource: "Gift of the Tanaka Family Foundation",
    creditLine: "Gift of the Tanaka Family Foundation, 2009",
    copyrightStatus: "All Rights Reserved",
    visibility: "public" as const,
  },
  {
    inventoryNumber: "DEMO-004",
    title: "Manuscript Fragment (Book of Hours)",
    artist: "Unknown Flemish Illuminator",
    dateDisplay: "c. 1380–1400",
    dateStart: "1380",
    dateEnd: "1400",
    classification: "Works on Paper",
    medium: "Tempera, gold leaf, and ink on vellum",
    dimensions: "17.5 × 12.3 cm",
    description:
      "Single leaf from a Book of Hours, depicting the Annunciation in a richly decorated border of acanthus leaves and grotesques. Gold leaf burnished over gesso ground. The calendar text on the reverse indicates Flemish origin. Purchased at Sotheby's London, 1994.",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/The_Hours_of_Henry_VIII_fol._87v-88r.jpg/440px-The_Hours_of_Henry_VIII_fol._87v-88r.jpg",
    accessionDate: "1994-05-22",
    acquisitionMethod: "Purchase",
    creditLine: "Purchased at Sotheby's London, 1994",
    copyrightStatus: "Public Domain",
    conditionReport: "Minor losses to gold leaf at upper left corner; vellum slightly cockled. Stable; stored flat in acid-free folder.",
    visibility: "public" as const,
  },
  {
    inventoryNumber: "DEMO-005",
    title: "Study for a Standing Figure (Recto)",
    artist: "Isabelle Fontaine",
    dateDisplay: "1887",
    dateStart: "1887",
    dateEnd: "1887",
    classification: "Paintings",
    medium: "Charcoal and white chalk on blue-grey laid paper",
    dimensions: "49 × 31 cm",
    description:
      "Preparatory study for the central figure in Fontaine's 'The Harvest Festival' (Musée d'Orsay, RF 2847). The confident hatching and anatomical assurance reflect her training under Alexandre Cabanel. Provenance: artist's estate; Private Collection, Paris; acquired 2003.",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/Eugène_Delacroix_-_La_liberté_guidant_le_peuple.jpg/800px-Eugène_Delacroix_-_La_liberté_guidant_le_peuple.jpg",
    accessionDate: "2003-09-10",
    acquisitionMethod: "Purchase",
    creditLine: "Museum Purchase, European Drawings Fund, 2003",
    copyrightStatus: "Public Domain",
    visibility: "private" as const,
  },
  {
    inventoryNumber: "DEMO-006",
    title: "Untitled (Carbon Negatives #12)",
    artist: "Priya Nair",
    dateDisplay: "2022",
    dateStart: "2022",
    dateEnd: "2022",
    classification: "Photography",
    medium: "Archival inkjet print on baryta paper, 2/3",
    dimensions: "120 × 80 cm",
    description:
      "From Nair's ongoing series documenting industrial sites reclaimed by vegetation. Shot on a large-format 4×5 camera in abandoned collieries across South Wales, then digitally inverted to produce a spectral, ethereal quality. The series won the Deutsche Börse Photography Foundation Prize 2023.",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/PNG_transparency_demonstration_1.png/280px-PNG_transparency_demonstration_1.png",
    accessionDate: "2023-02-14",
    acquisitionMethod: "Purchase",
    creditLine: "Museum Purchase, Contemporary Photography Fund, 2023",
    copyrightStatus: "All Rights Reserved",
    masterFileFormat: "TIFF 16-bit",
    resolutionAspectRatio: "5×4 in. negative; scan at 1800dpi",
    visibility: "public" as const,
  },
  {
    inventoryNumber: "DEMO-007",
    title: "Rhizome Network",
    artist: "Collective MESH (Chen, Abubakar, Svensson)",
    dateDisplay: "2016",
    dateStart: "2016",
    dateEnd: "2016",
    classification: "Digital Media",
    medium: "Interactive installation: custom software, 6 projectors, sensor array, bespoke hardware",
    dimensions: "Variable; room-scale (min. 10 × 8 × 3 m)",
    description:
      "Participants move through a projected mycorrhizal network that responds in real-time to their proximity and movement via ultrasonic sensors. The algorithm simulates nutrient exchange between nodes, making each interaction unique. Premiered at Ars Electronica 2016; exhibited in 11 institutions.",
    accessionDate: "2017-07-01",
    acquisitionMethod: "Commission",
    creditLine: "Commissioned with support from the Digital Arts Acquisition Fund, 2017",
    copyrightStatus: "All Rights Reserved",
    masterFileFormat: "Git repository (versioned source code)",
    osRequirements: "Ubuntu 22.04 LTS",
    softwareDependencies: "openFrameworks 0.11, OpenCV 4.x, liblo (OSC), custom firmware",
    hardwareSpecs: "6× Barco UDX-4K32 projectors, 12× Maxbotix XL-MaxSonar sensors, Mac Pro (2023)",
    installationRequirements: "Blacked-out gallery space; projectors ceiling-mounted on UNISTRUT grid; minimum 1-day installation window",
    interactivityDescription: "Participants walk through the projection space; proximity triggers growth animation and audio responses",
    spaceRequirements: "Minimum 10 × 8 × 3 m; load-bearing ceiling capable of supporting 6× 48 kg projectors",
    artistIntent: "The work proposes an analogy between underground fungal communication networks and emergent collective intelligence in human gatherings.",
    emulationStrategy: "Source code deposited with Rhizome ArtBase. Hardware components documented in preservation dossier MESH-2017-01.",
    visibility: "public" as const,
  },
  {
    inventoryNumber: "DEMO-008",
    title: "Portrait of a Woman in Red",
    artist: "Attributed to Jan van Kessel the Elder",
    dateDisplay: "c. 1660–1680",
    dateStart: "1660",
    dateEnd: "1680",
    classification: "Paintings",
    medium: "Oil on panel",
    dimensions: "38.5 × 29 cm",
    description:
      "Bust-length portrait of an unidentified woman wearing a crimson silk dress and pearl earrings. The confident three-quarter pose and tight handling of the lace collar are consistent with Van Kessel's documented practice. Previously attributed to the circle of Caspar Netscher; reattributed following technical examination in 2018.",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Johannes_Vermeer_-_Girl_Reading_a_Letter_by_an_Open_Window_-_Google_Art_Project.jpg/476px-Johannes_Vermeer_-_Girl_Reading_a_Letter_by_an_Open_Window_-_Google_Art_Project.jpg",
    accessionDate: "1962-04-03",
    acquisitionMethod: "Bequest",
    creditLine: "Bequest of Margaret F. Hollingsworth, 1962",
    copyrightStatus: "Public Domain",
    conditionReport: "Old restoration visible in raking light at lower right; panel stable with minor cradle repairs. Last conserved 2018.",
    visibility: "public" as const,
  },
];

// ─── Loans ─────────────────────────────────────────────────────────────────────

// ─── Fundraiser ────────────────────────────────────────────────────────────────

const DEMO_CAMPAIGN = {
  title: "Digital Preservation & Access Fund",
  description:
    "Our collection contains over 40 time-based media works whose software and hardware dependencies are approaching obsolescence. This campaign funds a three-year programme of digital preservation, emulation strategy development, and open-access digitisation — ensuring these works remain exhibitable for future generations.\n\nEdition proceeds are split: 70% directly to the preservation programme, 30% to a conservation endowment.",
  imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Cliff_walking_in_the_Grand_Canyon.jpg/640px-Cliff_walking_in_the_Grand_Canyon.jpg",
  editionSize: 100,
  priceUsd: "25.00",
  priceEth: "0.010",
  priceToken: null,
  soldCount: 12,
  status: "active" as const,
};

// ─── Main seed ─────────────────────────────────────────────────────────────────

export async function seedDemoContent(orgId: number): Promise<void> {
  try {
    logger.info({ orgId }, "Checking demo content…");
    // Skip if artifacts already exist for this org
    const [existing] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(artifactsTable)
      .where(eq(artifactsTable.orgId, orgId));

    if ((existing?.count ?? 0) > 0) {
      logger.info({ orgId }, "Demo content already present — skipping");
      return;
    }

    logger.info({ orgId }, "Seeding demo content…");

    // Insert artifacts and collect IDs
    const insertedArtifacts: Array<{ id: number; inventoryNumber: string; onLoan?: boolean }> = [];

    for (const art of DEMO_ARTIFACTS) {
      const [inserted] = await db
        .insert(artifactsTable)
        .values({ orgId, ...art })
        .returning({ id: artifactsTable.id, inventoryNumber: artifactsTable.inventoryNumber });

      if (inserted) {
        insertedArtifacts.push({ ...inserted, onLoan: (art as { onLoan?: boolean }).onLoan });

        // ARCHIVED provenance event for every artifact
        await db.insert(provenanceTable).values({
          artifactId: inserted.id,
          eventType: "ARCHIVED",
          description: `Artifact registered and archived: ${art.title}`,
        });
      }
    }

    logger.info({ count: insertedArtifacts.length }, "Artifacts seeded");

    // ── Active loan: "The Garden at Twilight" on loan to Tate Modern ──────────
    const loanArtifact = insertedArtifacts.find((a) => a.inventoryNumber === "DEMO-001");
    if (loanArtifact) {
      const loanStart = addDays(TODAY, -42);
      const loanEnd = addDays(TODAY, 48);
      const [loan] = await db
        .insert(loansTable)
        .values({
          orgId,
          artifactId: loanArtifact.id,
          borrowerName: "Tate Modern",
          borrowerAddress: "Bankside, London SE1 9TG, United Kingdom",
          startDate: loanStart,
          endDate: loanEnd,
          durationDays: 90,
          status: "active",
          notes: "Loan for the 'Light & Landscape 1900–1940' temporary exhibition. Crate transport via Hasenkamp Fine Art Logistics. Environmental conditions: 50±5% RH, 18±2°C.",
        })
        .returning({ id: loansTable.id });

      if (loan) {
        await db.insert(provenanceTable).values({
          artifactId: loanArtifact.id,
          eventType: "LOAN_INITIATED",
          description: `Loan initiated to Tate Modern for exhibition 'Light & Landscape 1900–1940'. Duration: 90 days.`,
        });
      }
    }

    // ── Concluded loan: "Manuscript Fragment" to British Library ─────────────
    const manuscriptArtifact = insertedArtifacts.find((a) => a.inventoryNumber === "DEMO-004");
    if (manuscriptArtifact) {
      const loanStart = addDays(TODAY, -180);
      const loanEnd = addDays(TODAY, -90);
      const [loan] = await db
        .insert(loansTable)
        .values({
          orgId,
          artifactId: manuscriptArtifact.id,
          borrowerName: "The British Library",
          borrowerAddress: "96 Euston Rd, London NW1 2DB, United Kingdom",
          startDate: loanStart,
          endDate: loanEnd,
          durationDays: 90,
          status: "concluded",
          notes: "Loan for 'Treasures of the Medieval Book' exhibition. Returned in excellent condition following multispectral imaging study (results shared with lending institution).",
        })
        .returning({ id: loansTable.id });

      if (loan) {
        await db.insert(provenanceTable).values({
          artifactId: manuscriptArtifact.id,
          eventType: "LOAN_INITIATED",
          description: `Loan initiated to The British Library for exhibition 'Treasures of the Medieval Book'.`,
        });
        await db.insert(provenanceTable).values({
          artifactId: manuscriptArtifact.id,
          eventType: "LOAN_CONCLUDED",
          description: `Loan concluded. Work returned in excellent condition. Multispectral imaging data shared with institution.`,
        });
      }
    }

    // ── Additional provenance events ──────────────────────────────────────────
    const rhizomeArtifact = insertedArtifacts.find((a) => a.inventoryNumber === "DEMO-007");
    if (rhizomeArtifact) {
      await db.insert(provenanceTable).values({
        artifactId: rhizomeArtifact.id,
        eventType: "NOTE",
        description: "Hardware audit completed 2025-11. Two ultrasonic sensors replaced (original units no longer manufactured). Replacement units tested and calibrated. Firmware updated to v2.4. Full condition report filed under MESH-2025-HW.",
      });
    }

    const portraitArtifact = insertedArtifacts.find((a) => a.inventoryNumber === "DEMO-008");
    if (portraitArtifact) {
      await db.insert(provenanceTable).values({
        artifactId: portraitArtifact.id,
        eventType: "METADATA_UPDATED",
        description: "Attribution revised from 'Circle of Caspar Netscher' to 'Attributed to Jan van Kessel the Elder' following technical examination (IR reflectography, X-ray, pigment analysis). Report filed under Conservation Dossier CD-2018-047.",
      });
    }

    // ── Fundraiser campaign ───────────────────────────────────────────────────
    await db.insert(fundraiserCampaignsTable).values({
      orgId,
      ...DEMO_CAMPAIGN,
    });

    logger.info({ orgId }, "Demo content seeded successfully");
  } catch (err) {
    logger.error({ err }, "Error seeding demo content — continuing");
  }
}
