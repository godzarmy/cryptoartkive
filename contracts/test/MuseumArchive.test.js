const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MuseumArchive", function () {
  let museum;
  let owner, curator, registrar, borrower, stranger;
  const PLACEHOLDER_FORWARDER = "0x0000000000000000000000000000000000000001";

  beforeEach(async function () {
    [owner, curator, registrar, borrower, stranger] = await ethers.getSigners();

    const MuseumArchive = await ethers.getContractFactory("MuseumArchive");
    museum = await MuseumArchive.deploy(PLACEHOLDER_FORWARDER, owner.address);

    const CURATOR_ROLE = await museum.CURATOR_ROLE();
    const REGISTRAR_ROLE = await museum.REGISTRAR_ROLE();

    await museum.grantRole(CURATOR_ROLE, curator.address);
    await museum.grantRole(REGISTRAR_ROLE, registrar.address);
  });

  describe("Deployment", function () {
    it("should set the correct name and symbol", async function () {
      expect(await museum.name()).to.equal("MuseumDigitalArchive");
      expect(await museum.symbol()).to.equal("MDA");
    });

    it("should assign admin roles to initial admin", async function () {
      const DEFAULT_ADMIN_ROLE = await museum.DEFAULT_ADMIN_ROLE();
      const CURATOR_ROLE = await museum.CURATOR_ROLE();
      const REGISTRAR_ROLE = await museum.REGISTRAR_ROLE();

      expect(await museum.hasRole(DEFAULT_ADMIN_ROLE, owner.address)).to.be.true;
      expect(await museum.hasRole(CURATOR_ROLE, owner.address)).to.be.true;
      expect(await museum.hasRole(REGISTRAR_ROLE, owner.address)).to.be.true;
    });
  });

  describe("archiveArtifact", function () {
    it("should mint a new NFT with the correct tokenURI", async function () {
      const ipfsURI = "ipfs://QmTestMetadataCID";
      const inventoryNumber = "INV-0001";

      await expect(museum.connect(curator).archiveArtifact(ipfsURI, inventoryNumber))
        .to.emit(museum, "ArtifactArchived")
        .withArgs(1, inventoryNumber, ipfsURI, curator.address);

      expect(await museum.tokenURI(1)).to.equal(ipfsURI);
      expect(await museum.inventoryNumbers(1)).to.equal(inventoryNumber);
      expect(await museum.ownerOf(1)).to.equal(curator.address);
      expect(await museum.totalSupply()).to.equal(1);
    });

    it("should revert for non-curator", async function () {
      await expect(
        museum.connect(stranger).archiveArtifact("ipfs://test", "INV-0002")
      ).to.be.reverted;
    });

    it("should revert when paused", async function () {
      await museum.pause();
      await expect(
        museum.connect(curator).archiveArtifact("ipfs://test", "INV-0003")
      ).to.be.revertedWithCustomError(museum, "EnforcedPause");
    });
  });

  describe("updateMetadata", function () {
    beforeEach(async function () {
      await museum.connect(curator).archiveArtifact("ipfs://original", "INV-0004");
    });

    it("should update tokenURI and emit event", async function () {
      const newURI = "ipfs://QmUpdatedCID";
      await expect(museum.connect(curator).updateMetadata(1, newURI))
        .to.emit(museum, "MetadataUpdated")
        .withArgs(1, newURI, curator.address);

      expect(await museum.tokenURI(1)).to.equal(newURI);
    });

    it("should revert for non-curator", async function () {
      await expect(museum.connect(stranger).updateMetadata(1, "ipfs://hacked")).to.be.reverted;
    });
  });

  describe("Loan Management", function () {
    beforeEach(async function () {
      await museum.connect(owner).archiveArtifact("ipfs://artwork", "INV-LOAN");
    });

    it("should register a loan and lock the token", async function () {
      const agreementCID = "QmLoanAgreement";

      await expect(
        museum.connect(registrar).registerLoan(1, borrower.address, 90, agreementCID)
      ).to.emit(museum, "LoanInitiated");

      const loan = await museum.artifactLoans(1);
      expect(loan.isActive).to.be.true;
      expect(loan.borrower).to.equal(borrower.address);
      expect(loan.loanAgreementCID).to.equal(agreementCID);
    });

    it("should prevent transfer of artifact while on loan", async function () {
      await museum.connect(registrar).registerLoan(1, borrower.address, 90, "QmAgreement");

      await expect(
        museum.connect(owner).transferFrom(owner.address, stranger.address, 1)
      ).to.be.revertedWith("MuseumArchive: Cannot transfer artifact while on loan");
    });

    it("should revert registering a second loan on an active one", async function () {
      await museum.connect(registrar).registerLoan(1, borrower.address, 30, "QmFirst");
      await expect(
        museum.connect(registrar).registerLoan(1, stranger.address, 60, "QmSecond")
      ).to.be.revertedWith("Artifact already on loan");
    });

    it("should conclude a loan and unlock the token", async function () {
      await museum.connect(registrar).registerLoan(1, borrower.address, 90, "QmAgree");

      await expect(museum.connect(registrar).concludeLoan(1))
        .to.emit(museum, "LoanConcluded")
        .withArgs(1, borrower.address);

      const loan = await museum.artifactLoans(1);
      expect(loan.isActive).to.be.false;

      await expect(
        museum.connect(owner).transferFrom(owner.address, stranger.address, 1)
      ).to.not.be.reverted;
    });
  });

  describe("Pause", function () {
    it("should allow admin to pause and unpause", async function () {
      await museum.pause();
      expect(await museum.paused()).to.be.true;
      await museum.unpause();
      expect(await museum.paused()).to.be.false;
    });

    it("should revert pause from non-admin", async function () {
      await expect(museum.connect(stranger).pause()).to.be.reverted;
    });
  });
});
