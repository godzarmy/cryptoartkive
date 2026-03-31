// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MuseumToken
 * @dev ERC-20 token for the CryptoArchive museum platform.
 *      - Owner can mint tokens (fundraising, initial distribution)
 *      - Public faucet function (testnet only) for users to acquire tokens
 *      - Rate-limited to prevent spam (0.5 hour per address on testnet)
 *      - Uses msg.sender intentionally (not _msgSender()) because this is a
 *        standalone ERC-20 without meta-transaction / EIP-2771 support.
 *        If gasless interaction is needed, add ERC2771Context (as in MuseumArchive.sol).
 *      - Configurable service fee for key curator actions (mint artifact, register campaign)
 *        Curators must approve this contract to spend serviceFee MUSE before each action.
 */
contract MuseumToken is ERC20, Ownable {
    // Faucet: mapping of address => last claim timestamp
    mapping(address => uint256) public lastFaucetClaim;
    
    // Faucet amount (in wei) — 100 tokens at 18 decimals
    uint256 public constant FAUCET_AMOUNT = 100 * 10 ** 18;
    
    // Faucet cooldown: 30 minutes (1800 seconds)
    uint256 public constant FAUCET_COOLDOWN = 30 minutes;
    
    // Tracks if faucet is enabled (can be disabled for mainnet)
    bool public faucetEnabled = true;

    // ── Service Fees ──────────────────────────────────────────────────────────
    // MUSE fee (18-decimal wei) deducted from curators per action.
    // Default: 10 MUSE per action. Set to 0 to disable.
    uint256 public serviceFee = 10 * 10 ** 18;

    // Address that collects service fees (defaults to owner).
    address public feeCollector;

    event FaucetClaimed(address indexed user, uint256 amount);
    event FaucetToggled(bool enabled);
    event ServiceFeeUpdated(uint256 newFee);
    event FeeCollectorUpdated(address indexed newCollector);
    event ServiceFeeCollected(address indexed payer, uint256 amount, string action);

    constructor() ERC20("Museum Token", "MUSE") Ownable(msg.sender) {
        // Initial supply: 10 million tokens (owned by deployer)
        _mint(msg.sender, 10_000_000 * 10 ** 18);
        feeCollector = msg.sender;
    }

    /**
     * @notice Mint tokens (owner only).
     * @param to     Recipient address.
     * @param amount Amount to mint (in wei).
     */
    function mint(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "Cannot mint to zero address");
        require(amount > 0, "Amount must be greater than 0");
        _mint(to, amount);
    }

    /**
     * @notice Testnet faucet: claim free tokens (rate-limited per address).
     */
    function faucet() external {
        require(faucetEnabled, "Faucet is disabled");
        require(
            block.timestamp >= lastFaucetClaim[msg.sender] + FAUCET_COOLDOWN,
            "Must wait for cooldown before next claim"
        );

        lastFaucetClaim[msg.sender] = block.timestamp;
        _mint(msg.sender, FAUCET_AMOUNT);

        emit FaucetClaimed(msg.sender, FAUCET_AMOUNT);
    }

    /**
     * @notice Get time remaining before next faucet claim (returns 0 if ready to claim).
     */
    function getTimeUntilNextClaim(address user) external view returns (uint256) {
        uint256 nextClaimTime = lastFaucetClaim[user] + FAUCET_COOLDOWN;
        if (block.timestamp >= nextClaimTime) {
            return 0;
        }
        unchecked {
            return nextClaimTime - block.timestamp;
        }
    }

    /**
     * @notice Toggle the faucet on/off (owner only).
     */
    function toggleFaucet() external onlyOwner {
        faucetEnabled = !faucetEnabled;
        emit FaucetToggled(faucetEnabled);
    }

    // ==========================================================================
    //  SERVICE FEES
    // ==========================================================================

    /**
     * @notice Update the MUSE service fee for curator actions.
     * @param newFee  Fee amount in 18-decimal wei. Set to 0 to disable.
     */
    function setServiceFee(uint256 newFee) external onlyOwner {
        serviceFee = newFee;
        emit ServiceFeeUpdated(newFee);
    }

    /**
     * @notice Update the address that collects service fees.
     * @param newCollector  New fee collector address.
     */
    function setFeeCollector(address newCollector) external onlyOwner {
        require(newCollector != address(0), "Invalid fee collector");
        feeCollector = newCollector;
        emit FeeCollectorUpdated(newCollector);
    }

    /**
     * @notice Collect a service fee from the caller (curator).
     *         The caller must have approved this contract to spend at least serviceFee MUSE.
     *         If serviceFee is 0, this is a no-op.
     * @param action  Human-readable label for the action (e.g. "mint_artifact").
     */
    function collectServiceFee(string calldata action) external {
        if (serviceFee == 0) return;
        require(
            allowance(msg.sender, address(this)) >= serviceFee,
            "Approve MUSE service fee first"
        );
        _transfer(msg.sender, feeCollector, serviceFee);
        emit ServiceFeeCollected(msg.sender, serviceFee, action);
    }
}
