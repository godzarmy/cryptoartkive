// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// OpenZeppelin Contracts: The Gold Standard for Security
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/metatx/ERC2771Context.sol";

/**
 * @title MuseumArchive
 * @dev A robust system for archiving artwork and managing inter-institutional loans.
 *      Implements ERC-721 for unique digital surrogates and EIP-2771 for gasless
 *      interaction — allowing museum curators to interact without managing crypto gas.
 *
 *      Metadata follows Linked Art / CIDOC-CRM JSON-LD standard stored on IPFS.
 *      SHA-256 cryptographic hash of the original asset is embedded in the metadata.
 *
 * @notice Roles:
 *   - DEFAULT_ADMIN_ROLE: Museum Director / IT Head. Can manage all roles and pause contract.
 *   - CURATOR_ROLE: Can mint new archive records and update metadata.
 *   - REGISTRAR_ROLE: Can initiate and conclude loans.
 */
contract MuseumArchive is ERC721URIStorage, AccessControl, Pausable, ERC2771Context {

    uint256 private _tokenIdCounter;

    // --- Role Definitions ---
    bytes32 public constant CURATOR_ROLE    = keccak256("CURATOR_ROLE");
    bytes32 public constant REGISTRAR_ROLE  = keccak256("REGISTRAR_ROLE");

    // --- Loan Data Structure ---
    /**
     * @dev Represents a temporary custodianship agreement.
     *      The NFT remains in the owner's wallet; this struct records the loan state.
     *      While isActive, the _update hook prevents any transfer of the token.
     */
    struct Loan {
        address borrower;           // Wallet address of the borrowing institution
        uint256 startTime;          // Unix timestamp of loan commencement
        uint256 duration;           // Duration in seconds
        uint256 collateral;         // Value in Wei (0 for institutional agreements)
        string  loanAgreementCID;   // IPFS CID of the signed PDF agreement
        bool    isActive;           // True if loan is ongoing
    }

    // tokenId => Loan
    mapping(uint256 => Loan) public artifactLoans;

    // tokenId => inventory number (for off-chain lookup)
    mapping(uint256 => string) public inventoryNumbers;

    // --- Events ---
    event ArtifactArchived(
        uint256 indexed tokenId,
        string  inventoryNumber,
        string  tokenURI,
        address indexed archivist
    );
    event LoanInitiated(
        uint256 indexed tokenId,
        address indexed borrower,
        uint256 endTime,
        string  agreementCID
    );
    event LoanConcluded(
        uint256 indexed tokenId,
        address indexed borrower
    );
    event MetadataUpdated(
        uint256 indexed tokenId,
        string  newURI,
        address indexed updatedBy
    );

    // --- Constructor ---
    /**
     * @param trustedForwarder Address of the Biconomy/Defender EIP-2771 forwarder contract.
     *        Polygon Mainnet Biconomy Forwarder: 0x86C80a8aa58e0A3fa9F2E45f5d72Db69785e3978
     *        (Always verify from official Biconomy docs before deploying.)
     * @param initialAdmin     Address of the deploying Museum Admin wallet.
     */
    constructor(address trustedForwarder, address initialAdmin)
        ERC721("MuseumDigitalArchive", "MDA")
        ERC2771Context(trustedForwarder)
    {
        _grantRole(DEFAULT_ADMIN_ROLE, initialAdmin);
        _grantRole(CURATOR_ROLE,       initialAdmin);
        _grantRole(REGISTRAR_ROLE,     initialAdmin);
    }

    // ==========================================================================
    //  CORE ARCHIVING
    // ==========================================================================

    /**
     * @notice Mints a new ERC-721 Digital Surrogate for a physical artwork.
     * @dev    Only callable by accounts with CURATOR_ROLE.
     *         _msgSender() is used (not msg.sender) so gasless relayers work correctly.
     * @param  ipfsTokenURI     The IPFS URI pointing to the Linked Art JSON-LD metadata.
     *                          Format: ipfs://<CID>
     * @param  inventoryNumber  Museum inventory number for this object (e.g. "INV-1024").
     * @return tokenId          The newly assigned token ID.
     */
    function archiveArtifact(
        string memory ipfsTokenURI,
        string memory inventoryNumber
    )
        public
        onlyRole(CURATOR_ROLE)
        whenNotPaused
        returns (uint256)
    {
        _tokenIdCounter++;
        uint256 newTokenId = _tokenIdCounter;

        _mint(_msgSender(), newTokenId);
        _setTokenURI(newTokenId, ipfsTokenURI);
        inventoryNumbers[newTokenId] = inventoryNumber;

        emit ArtifactArchived(newTokenId, inventoryNumber, ipfsTokenURI, _msgSender());
        return newTokenId;
    }

    /**
     * @notice Updates the IPFS metadata pointer for an artifact.
     * @dev    Used when new scholarship, restoration events, or re-attributions occur.
     *         The token ID stays the same — providing a persistent on-chain identifier —
     *         but the metadata CID changes, creating an auditable update history via events.
     * @param  tokenId   The artifact's token ID.
     * @param  newURI    The new IPFS URI (ipfs://<newCID>).
     */
    function updateMetadata(uint256 tokenId, string memory newURI)
        public
        onlyRole(CURATOR_ROLE)
        whenNotPaused
    {
        require(ownerOf(tokenId) != address(0), "Artifact does not exist");
        _setTokenURI(tokenId, newURI);
        emit MetadataUpdated(tokenId, newURI, _msgSender());
    }

    // ==========================================================================
    //  LOAN MANAGEMENT
    // ==========================================================================

    /**
     * @notice Registers a temporary loan of an artifact to another institution.
     * @dev    While a loan is active, the _update hook prevents any token transfer —
     *         an artwork cannot be sold while it is legally bound to a borrower.
     * @param  tokenId       The artifact's token ID.
     * @param  borrower      Wallet address of the borrowing institution.
     * @param  durationInDays Length of the loan period.
     * @param  agreementCID  IPFS CID of the signed loan agreement PDF.
     */
    function registerLoan(
        uint256 tokenId,
        address borrower,
        uint256 durationInDays,
        string memory agreementCID
    )
        public
        onlyRole(REGISTRAR_ROLE)
        whenNotPaused
    {
        require(
            ownerOf(tokenId) == _msgSender() || hasRole(DEFAULT_ADMIN_ROLE, _msgSender()),
            "Not owner or admin"
        );
        require(!artifactLoans[tokenId].isActive, "Artifact already on loan");
        require(borrower != address(0), "Invalid borrower address");

        uint256 durationSec = durationInDays * 1 days;

        artifactLoans[tokenId] = Loan({
            borrower:         borrower,
            startTime:        block.timestamp,
            duration:         durationSec,
            collateral:       0,
            loanAgreementCID: agreementCID,
            isActive:         true
        });

        emit LoanInitiated(tokenId, borrower, block.timestamp + durationSec, agreementCID);
    }

    /**
     * @notice Marks a loan as concluded and unlocks the artifact for transfer.
     * @param  tokenId The artifact's token ID.
     */
    function concludeLoan(uint256 tokenId)
        public
        onlyRole(REGISTRAR_ROLE)
    {
        require(artifactLoans[tokenId].isActive, "No active loan found");

        address borrower = artifactLoans[tokenId].borrower;
        delete artifactLoans[tokenId]; // Resets the struct; isActive becomes false

        emit LoanConcluded(tokenId, borrower);
    }

    /**
     * @dev Override ERC-721 transfer hook to enforce loan lock.
     *      Any transfer (including sale or gift) reverts if the artifact is on loan.
     */
    function _update(address to, uint256 tokenId, address auth)
        internal
        override
        returns (address)
    {
        require(
            !artifactLoans[tokenId].isActive,
            "MuseumArchive: Cannot transfer artifact while on loan"
        );
        return super._update(to, tokenId, auth);
    }

    // ==========================================================================
    //  ADMINISTRATIVE
    // ==========================================================================

    /**
     * @notice Pauses all state-changing operations. Use in emergency (e.g., exploit discovered).
     */
    function pause() public onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    /**
     * @notice Unpauses the contract.
     */
    function unpause() public onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    /**
     * @notice Returns the total number of artifacts ever minted.
     */
    function totalSupply() public view returns (uint256) {
        return _tokenIdCounter;
    }

    // ==========================================================================
    //  EIP-2771 GASLESS OVERRIDES
    // ==========================================================================
    //  These boilerplate overrides ensure _msgSender() resolves to the original
    //  user's address (not the relayer's address) when a meta-transaction is used.

    function _msgSender()
        internal view
        override(Context, ERC2771Context)
        returns (address sender)
    {
        return ERC2771Context._msgSender();
    }

    function _msgData()
        internal view
        override(Context, ERC2771Context)
        returns (bytes calldata)
    {
        return ERC2771Context._msgData();
    }

    function _contextSuffixLength()
        internal view
        override(ERC2771Context)
        returns (uint256)
    {
        return ERC2771Context._contextSuffixLength();
    }

    // ==========================================================================
    //  INTERFACE SUPPORT
    // ==========================================================================

    function supportsInterface(bytes4 interfaceId)
        public view
        override(ERC721URIStorage, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
