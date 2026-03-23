import { Router, type IRouter } from "express";

const router: IRouter = Router();

const CONTRACT_ADDRESS = process.env["MUSEUM_CONTRACT_ADDRESS"] ?? null;
const NETWORK = "polygon_amoy";
const CHAIN_ID = 80002;
const EXPLORER_BASE = "https://amoy.polygonscan.com";

router.get("/config", (_req, res) => {
  res.json({
    contractAddress: CONTRACT_ADDRESS,
    network: NETWORK,
    chainId: CHAIN_ID,
    explorerBase: EXPLORER_BASE,
    explorerContractUrl: CONTRACT_ADDRESS
      ? `${EXPLORER_BASE}/address/${CONTRACT_ADDRESS}`
      : null,
  });
});

export default router;
