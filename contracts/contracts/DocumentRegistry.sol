// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title DocumentRegistry
 * @dev Immutable on-chain registry for institutional PDF documents.
 *      Stores SHA-256 content hash + IPFS CID for loan agreements,
 *      appraisals, certificates of authenticity, and any supporting
 *      archival documents. Each entry is permanently timestamped and
 *      cannot be deleted or altered — providing tamper-proof provenance.
 *
 * @notice Roles:
 *   - DEFAULT_ADMIN_ROLE: Can manage roles and pause the contract.
 *   - REGISTRAR_ROLE: Can register new documents.
 */
contract DocumentRegistry is AccessControl, Pausable {

    uint256 private _docIdCounter;

    bytes32 public constant REGISTRAR_ROLE = keccak256("REGISTRAR_ROLE");

    // --- Document Types ---
    // Kept as a free-form string so the registry is extensible without
    // redeployment. Recommended values: "loan-agreement", "certificate",
    // "appraisal", "provenance-report", "condition-report", "other".

    // --- Document Record ---
    struct Document {
        uint256 id;             // Sequential on-chain ID (1-based)
        bytes32 sha256Hash;     // SHA-256 hash of the original PDF file
        string  ipfsCID;        // IPFS v1 CID (e.g. bafybei...)
        string  documentType;   // Free-form type label
        string  orgSlug;        // Tenant identifier (off-chain)
        string  title;          // Human-readable title
        address registeredBy;   // Wallet that registered the document
        uint256 registeredAt;   // block.timestamp at registration
    }

    // docId => Document
    mapping(uint256 => Document) private _documents;

    // sha256Hash => docId (for duplicate detection)
    mapping(bytes32 => uint256) public hashToDocId;

    // --- Events ---
    event DocumentRegistered(
        uint256 indexed docId,
        bytes32 indexed sha256Hash,
        string  ipfsCID,
        string  documentType,
        string  orgSlug,
        string  title,
        address indexed registeredBy,
        uint256 registeredAt
    );

    // --- Constructor ---
    constructor(address initialAdmin) {
        _grantRole(DEFAULT_ADMIN_ROLE, initialAdmin);
        _grantRole(REGISTRAR_ROLE, initialAdmin);
    }

    // ==========================================================================
    //  CORE REGISTRATION
    // ==========================================================================

    /**
     * @notice Register a document's content hash and IPFS location on-chain.
     * @dev    The sha256Hash must be unique — registering the same file twice reverts.
     *         Off-chain the caller should upload the PDF to IPFS first and pass the CID here.
     *
     * @param  sha256Hash    keccak-compatible bytes32 representation of the file's SHA-256 digest.
     *                       Compute off-chain: sha256(pdfBytes) → 32-byte hex → bytes32.
     * @param  ipfsCID       IPFS Content Identifier of the pinned PDF (e.g. "bafybei...").
     * @param  documentType  Type label (e.g. "loan-agreement", "certificate").
     * @param  orgSlug       Organisation slug for off-chain filtering (e.g. "demo").
     * @param  title         Human-readable title for this document.
     * @return docId         The sequential on-chain document ID.
     */
    function registerDocument(
        bytes32 sha256Hash,
        string calldata ipfsCID,
        string calldata documentType,
        string calldata orgSlug,
        string calldata title
    )
        external
        onlyRole(REGISTRAR_ROLE)
        whenNotPaused
        returns (uint256 docId)
    {
        require(sha256Hash != bytes32(0), "Hash cannot be zero");
        require(bytes(ipfsCID).length > 0, "IPFS CID required");
        require(hashToDocId[sha256Hash] == 0, "Document already registered");

        _docIdCounter++;
        docId = _docIdCounter;

        _documents[docId] = Document({
            id:           docId,
            sha256Hash:   sha256Hash,
            ipfsCID:      ipfsCID,
            documentType: documentType,
            orgSlug:      orgSlug,
            title:        title,
            registeredBy: msg.sender,
            registeredAt: block.timestamp
        });

        hashToDocId[sha256Hash] = docId;

        emit DocumentRegistered(
            docId,
            sha256Hash,
            ipfsCID,
            documentType,
            orgSlug,
            title,
            msg.sender,
            block.timestamp
        );
    }

    // ==========================================================================
    //  VIEWS
    // ==========================================================================

    /**
     * @notice Retrieve a document record by its on-chain ID.
     */
    function getDocument(uint256 docId)
        external view
        returns (Document memory)
    {
        require(docId > 0 && docId <= _docIdCounter, "Document not found");
        return _documents[docId];
    }

    /**
     * @notice Look up a document ID by its SHA-256 hash.
     *         Returns 0 if the document is not registered.
     */
    function getDocIdByHash(bytes32 sha256Hash)
        external view
        returns (uint256)
    {
        return hashToDocId[sha256Hash];
    }

    /**
     * @notice Total number of documents ever registered.
     */
    function totalDocuments() external view returns (uint256) {
        return _docIdCounter;
    }

    // ==========================================================================
    //  ADMINISTRATIVE
    // ==========================================================================

    function pause()   public onlyRole(DEFAULT_ADMIN_ROLE) { _pause(); }
    function unpause() public onlyRole(DEFAULT_ADMIN_ROLE) { _unpause(); }
}
