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

    event FaucetClaimed(address indexed user, uint256 amount);
    event FaucetToggled(bool enabled);

    constructor() ERC20("Museum Token", "MUSE") Ownable(msg.sender) {
        // Initial supply: 10 million tokens (owned by deployer)
        _mint(msg.sender, 10_000_000 * 10 ** 18);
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
}
