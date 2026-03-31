// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/**
 * @title FundraiserEdition
 * @dev ERC-1155 contract for museum fundraising campaigns.
 *      Each campaign is a unique token ID with a fixed max supply and MATIC/token price.
 *      Buyers can mint directly by sending MATIC or tokens. The owner can also mint on behalf
 *      of buyers (e.g., after a Stripe payment) and withdraw proceeds.
 */
contract FundraiserEdition is ERC1155, Ownable, ReentrancyGuard {
    using Strings for uint256;

    uint256 private _campaignCounter;
    IERC20 public immutable museumToken;

    struct Campaign {
        string  title;
        string  metadataUri;   // IPFS URI of the campaign metadata (image + description)
        uint256 maxSupply;     // Maximum number of editions
        uint256 minted;        // Number of editions minted so far
        uint256 priceWei;      // Price per edition in wei (MATIC)
        uint256 tokenPrice;    // Price per edition in MUSE tokens (18 decimals)
        bool    active;        // Whether the campaign is accepting purchases
        address payable recipient; // Wallet that receives proceeds
    }

    // campaignId => Campaign
    mapping(uint256 => Campaign) public campaigns;

    // campaignId => buyer address => amount minted
    mapping(uint256 => mapping(address => uint256)) public mintedPerBuyer;

    // --- Events ---
    event CampaignCreated(
        uint256 indexed campaignId,
        string  title,
        string  metadataUri,
        uint256 maxSupply,
        uint256 priceWei,
        address recipient
    );

    event EditionMinted(
        uint256 indexed campaignId,
        address indexed to,
        uint256 amount,
        bool    paidOnChain,
        string  paymentMethod
    );

    event CampaignToggled(uint256 indexed campaignId, bool active);

    event Withdrawal(address indexed to, uint256 amount);

    event TokenWithdrawal(address indexed to, uint256 amount);

    // Base URI for token metadata — overridden per-token via campaign metadataUri
    constructor(address _museumToken) ERC1155("") Ownable(msg.sender) {
        require(_museumToken != address(0), "Invalid token address");
        museumToken = IERC20(_museumToken);
    }

    // ==========================================================================
    //  CAMPAIGN MANAGEMENT (owner only)
    // ==========================================================================

    /**
     * @notice Creates a new fundraising campaign.
     * @param title        Human-readable campaign title.
     * @param metadataUri  IPFS URI of the campaign image and description JSON.
     * @param maxSupply    Maximum number of editions that can be minted.
     * @param priceWei     Price per edition in wei (MATIC).
     * @param tokenPrice   Price per edition in MUSE tokens (18 decimals).
     * @param recipient    Address that receives all proceeds from this campaign.
     * @return campaignId  The newly assigned campaign / token ID.
     */
    function createCampaign(
        string memory title,
        string memory metadataUri,
        uint256 maxSupply,
        uint256 priceWei,
        uint256 tokenPrice,
        address payable recipient
    ) external onlyOwner returns (uint256) {
        require(maxSupply > 0, "Max supply must be > 0");
        require(recipient != address(0), "Invalid recipient");

        _campaignCounter++;
        uint256 campaignId = _campaignCounter;

        campaigns[campaignId] = Campaign({
            title:       title,
            metadataUri: metadataUri,
            maxSupply:   maxSupply,
            minted:      0,
            priceWei:    priceWei,
            tokenPrice:  tokenPrice,
            active:      true,
            recipient:   recipient
        });

        emit CampaignCreated(campaignId, title, metadataUri, maxSupply, priceWei, recipient);
        return campaignId;
    }

    /**
     * @notice Toggle a campaign's active status.
     */
    function toggleCampaign(uint256 campaignId) external onlyOwner {
        require(campaigns[campaignId].maxSupply > 0, "Campaign does not exist");
        campaigns[campaignId].active = !campaigns[campaignId].active;
        emit CampaignToggled(campaignId, campaigns[campaignId].active);
    }

    /**
     * @notice Mint editions on behalf of a buyer (e.g., after Stripe payment).
     *         Called by the contract owner/backend signer.
     * @param campaignId  The campaign to mint from.
     * @param to          The recipient wallet address.
     * @param amount      Number of editions to mint.
     */
    function mintForBuyer(
        uint256 campaignId,
        address to,
        uint256 amount
    ) external onlyOwner nonReentrant {
        Campaign storage c = campaigns[campaignId];
        require(c.maxSupply > 0, "Campaign does not exist");
        require(c.active, "Campaign is not active");
        require(c.minted + amount <= c.maxSupply, "Exceeds max supply");
        require(to != address(0), "Invalid recipient address");

        c.minted += amount;
        mintedPerBuyer[campaignId][to] += amount;
        _mint(to, campaignId, amount, "");

        emit EditionMinted(campaignId, to, amount, false, "stripe");
    }

    // ==========================================================================
    //  PUBLIC PURCHASE (crypto)
    // ==========================================================================

    /**
     * @notice Mint editions by sending MATIC. Price is per edition.
     * @param campaignId  The campaign to purchase from.
     * @param amount      Number of editions to purchase.
     */
    function mint(uint256 campaignId, uint256 amount) external payable nonReentrant {
        Campaign storage c = campaigns[campaignId];
        require(c.maxSupply > 0, "Campaign does not exist");
        require(c.active, "Campaign is not active");
        require(amount > 0, "Amount must be > 0");
        require(c.minted + amount <= c.maxSupply, "Exceeds max supply");
        require(msg.value == c.priceWei * amount, "Incorrect MATIC sent");

        c.minted += amount;
        mintedPerBuyer[campaignId][msg.sender] += amount;
        _mint(msg.sender, campaignId, amount, "");

        // Forward proceeds directly to the campaign recipient
        (bool sent, ) = c.recipient.call{value: msg.value}("");
        require(sent, "MATIC transfer failed");

        emit EditionMinted(campaignId, msg.sender, amount, true, "matic");
    }

    /**
     * @notice Mint editions by sending MUSE tokens. Price is per edition.
     *         Requires prior approval of this contract to spend tokens.
     * @param campaignId  The campaign to purchase from.
     * @param amount      Number of editions to purchase.
     */
    function mintWithToken(uint256 campaignId, uint256 amount) external nonReentrant {
        Campaign storage c = campaigns[campaignId];
        require(c.maxSupply > 0, "Campaign does not exist");
        require(c.active, "Campaign is not active");
        require(amount > 0, "Amount must be > 0");
        require(c.minted + amount <= c.maxSupply, "Exceeds max supply");
        require(c.tokenPrice > 0, "Token payment not available for this campaign");

        uint256 totalCost = c.tokenPrice * amount;
        require(
            museumToken.allowance(msg.sender, address(this)) >= totalCost,
            "Insufficient token allowance"
        );

        // Transfer tokens from buyer to campaign recipient
        require(
            museumToken.transferFrom(msg.sender, c.recipient, totalCost),
            "Token transfer failed"
        );

        c.minted += amount;
        mintedPerBuyer[campaignId][msg.sender] += amount;
        _mint(msg.sender, campaignId, amount, "");

        emit EditionMinted(campaignId, msg.sender, amount, true, "token");
    }

    // ==========================================================================
    //  ADMINISTRATIVE
    // ==========================================================================

    /**
     * @notice Withdraw any MATIC held by the contract (fallback safety valve).
     */
    function withdraw() external onlyOwner nonReentrant {
        uint256 bal = address(this).balance;
        require(bal > 0, "Nothing to withdraw");
        (bool sent, ) = payable(owner()).call{value: bal}("");
        require(sent, "Withdrawal transfer failed");
        emit Withdrawal(owner(), bal);
    }

    /**
     * @notice Withdraw any tokens held by the contract (fallback safety valve).
     */
    function withdrawTokens(uint256 amount) external onlyOwner nonReentrant {
        require(amount > 0, "Amount must be > 0");
        require(
            museumToken.transfer(owner(), amount),
            "Token transfer failed"
        );
        emit TokenWithdrawal(owner(), amount);
    }

    /**
     * @notice Returns the total number of campaigns created.
     */
    function totalCampaigns() external view returns (uint256) {
        return _campaignCounter;
    }

    /**
     * @notice Returns the metadata URI for a given token / campaign ID.
     */
    function uri(uint256 tokenId) public view override returns (string memory) {
        Campaign storage c = campaigns[tokenId];
        require(c.maxSupply > 0, "Campaign does not exist");
        return c.metadataUri;
    }

}
