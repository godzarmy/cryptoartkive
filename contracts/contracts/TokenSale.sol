// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title TokenSale
 * @dev Accepts MATIC and transfers MUSE from treasury to the buyer at a fixed exchange rate.
 *      Also supports batch airdrops by the owner for curator rewards / membership grants.
 *
 * Usage:
 *   Deploy:  npx hardhat run scripts/deploy-token.js --network polygon_amoy
 *   Buy:     tokensale.buyWithMatic{ value: amountInWei }()
 *   Airdrop: tokensale.airdrop([addr1, addr2, ...], amountPerAddress)
 *
 * Before selling the owner must transfer MUSE into this contract as the treasury.
 */
contract TokenSale is Ownable, ReentrancyGuard {
    IERC20 public immutable museumToken;

    /**
     * @notice How many MUSE tokens (in 18-decimal wei) per 1 MATIC.
     *         Default: 100 MUSE per MATIC (100 * 10^18).
     */
    uint256 public ratePerMatic = 100 * 10 ** 18;

    event TokensPurchased(address indexed buyer, uint256 maticSent, uint256 museReceived);
    event AirdropSent(address indexed recipient, uint256 amount);
    event RateUpdated(uint256 newRate);
    event Withdrawn(address indexed to, uint256 amount);

    constructor(address _museumToken) Ownable(msg.sender) {
        require(_museumToken != address(0), "Invalid token address");
        museumToken = IERC20(_museumToken);
    }

    // ==========================================================================
    //  PUBLIC PURCHASE
    // ==========================================================================

    /**
     * @notice Buy MUSE tokens by sending MATIC.
     *         The caller receives ratePerMatic * msg.value / 1e18 MUSE tokens.
     *         Reverts if the contract does not hold enough MUSE.
     */
    function buyWithMatic() external payable nonReentrant {
        require(msg.value > 0, "Must send MATIC");

        uint256 museAmount = (msg.value * ratePerMatic) / 1 ether;
        require(museAmount > 0, "MUSE amount rounds to zero");

        uint256 available = museumToken.balanceOf(address(this));
        require(available >= museAmount, "Insufficient MUSE in treasury");

        require(museumToken.transfer(msg.sender, museAmount), "MUSE transfer failed");

        emit TokensPurchased(msg.sender, msg.value, museAmount);
    }

    // ==========================================================================
    //  OWNER-ONLY FUNCTIONS
    // ==========================================================================

    /**
     * @notice Batch-airdrop MUSE to multiple addresses.
     * @param recipients  Array of wallet addresses to receive MUSE.
     * @param amount      Amount of MUSE (in 18-decimal wei) each address receives.
     */
    function airdrop(address[] calldata recipients, uint256 amount) external onlyOwner nonReentrant {
        require(recipients.length > 0, "No recipients");
        require(amount > 0, "Amount must be > 0");

        uint256 totalNeeded = amount * recipients.length;
        uint256 available = museumToken.balanceOf(address(this));
        require(available >= totalNeeded, "Insufficient MUSE for airdrop");

        for (uint256 i = 0; i < recipients.length; i++) {
            require(recipients[i] != address(0), "Invalid recipient address");
            require(museumToken.transfer(recipients[i], amount), "MUSE transfer failed");
            emit AirdropSent(recipients[i], amount);
        }
    }

    /**
     * @notice Update the exchange rate.
     * @param newRate  New MUSE-per-MATIC rate in 18-decimal wei (e.g., 100 * 10^18 = 100 MUSE/MATIC).
     */
    function setRate(uint256 newRate) external onlyOwner {
        require(newRate > 0, "Rate must be > 0");
        ratePerMatic = newRate;
        emit RateUpdated(newRate);
    }

    /**
     * @notice Withdraw MATIC proceeds to owner.
     */
    function withdrawMatic() external onlyOwner nonReentrant {
        uint256 bal = address(this).balance;
        require(bal > 0, "Nothing to withdraw");
        payable(owner()).transfer(bal);
        emit Withdrawn(owner(), bal);
    }

    /**
     * @notice Withdraw any MUSE held in this contract back to owner (e.g., to wind down).
     */
    function withdrawMuse(uint256 amount) external onlyOwner nonReentrant {
        require(amount > 0, "Amount must be > 0");
        require(museumToken.transfer(owner(), amount), "MUSE transfer failed");
    }

    /**
     * @notice Returns the current MUSE balance of this contract (treasury).
     */
    function treasuryBalance() external view returns (uint256) {
        return museumToken.balanceOf(address(this));
    }

    receive() external payable {
        revert("Use buyWithMatic()");
    }
}
