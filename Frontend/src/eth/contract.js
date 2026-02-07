import { ethers } from "ethers";
import VotingArtifact from "../contracts/VotingSystem.json";

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || "0x7B10E22992b1aC4699D638b41c597F90aBF00E51";

function getEthereum() {
  const { ethereum } = window;
  if (!ethereum) throw new Error("MetaMask is not installed");
  return ethereum;
}

function isV6() {
  return !!ethers.BrowserProvider;
}

export async function getProvider() {
  const ethereum = getEthereum();
  if (isV6()) {
    return new ethers.BrowserProvider(ethereum);
  }
  return new ethers.providers.Web3Provider(ethereum);
}

export async function getSigner() {
  const provider = await getProvider();
  try {
    if (window?.ethereum?.request) {
      await window.ethereum.request({ method: "eth_requestAccounts", params: [] });
    } else if (provider.send) {
      await provider.send("eth_requestAccounts", []);
    } else if (provider.provider?.request) {
      await provider.provider.request({ method: "eth_requestAccounts" });
    }
  } catch (e) {
    throw e;
  }
  if (isV6()) {
    return await provider.getSigner();
  }
  return provider.getSigner();
}

export async function ensureConnected() {
  const ethereum = getEthereum();
  try {
    await ethereum.request({ method: "eth_requestAccounts", params: [] });
  } catch (e) {
    try {
      await ethereum.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }]
      });
    } catch (permErr) {
      throw e;
    }
  }
  return await getMyAddress();
}

export function onAccountsChanged(callback) {
  const ethereum = window?.ethereum;
  if (!ethereum || typeof ethereum.on !== "function") return () => {};
  const handler = (accounts) => {
    try { callback(accounts?.[0] || ""); } catch {}
  };
  ethereum.on("accountsChanged", handler);
  return () => {
    try { ethereum.removeListener("accountsChanged", handler); } catch {}
  };
}

export function onChainChanged(callback) {
  const ethereum = window?.ethereum;
  if (!ethereum || typeof ethereum.on !== "function") return () => {};
  const handler = (_chainId) => { try { callback(_chainId); } catch {} };
  ethereum.on("chainChanged", handler);
  return () => { try { ethereum.removeListener("chainChanged", handler); } catch {} };
}

async function assertContractCode(address, provider) {
  const code = await (isV6() ? provider.getCode(address) : provider.getCode(address));
  if (!code || code === "0x" || code === "0x0") {
    const net = await (isV6() ? provider.getNetwork() : provider.getNetwork());
    const chainId = Number(net?.chainId || 0);
    throw new Error(`No contract code at ${address} on chainId ${chainId}. Make sure MetaMask is on the correct network and the address is a deployed contract.`);
  }
}

export async function getContract(readOnly = false) {
  if (!CONTRACT_ADDRESS) throw new Error("VITE_CONTRACT_ADDRESS is not set");
  const abi = VotingArtifact;
  if (!abi) throw new Error("VotingSystem ABI not found");

  if (readOnly) {
    const provider = await getProvider();
    await assertContractCode(CONTRACT_ADDRESS, provider);
    return new ethers.Contract(CONTRACT_ADDRESS, abi, provider);
  }
  const signer = await getSigner();
  const provider = isV6() ? signer.provider : signer.provider;
  await assertContractCode(CONTRACT_ADDRESS, provider);
  return new ethers.Contract(CONTRACT_ADDRESS, abi, signer);
}

export async function getMyAddress() {
  try {
    const signer = await getSigner();
    return await signer.getAddress();
  } catch {
    return "";
  }
}

// ============================================
// CAMPAIGN FUNCTIONS
// ============================================

export async function createCampaign(name, description) {
  const contract = await getContract();
  const tx = await contract.createCampaign(name, description);
  const receipt = await tx.wait();
  // Extract campaignId from event
  const event = receipt.logs?.find(log => {
    try {
      const parsed = contract.interface.parseLog(log);
      return parsed?.name === "CampaignCreated";
    } catch { return false; }
  });
  if (event) {
    const parsed = contract.interface.parseLog(event);
    return parsed.args.campaignId.toString();
  }
  // Fallback: get latest campaign count
  const count = await contract.getCampaignCount();
  return count.toString();
}

export async function getCampaignCount() {
  const contract = await getContract(true);
  const count = await contract.getCampaignCount();
  return Number(count);
}

export async function getCampaignIds() {
  const contract = await getContract(true);
  const ids = await contract.getCampaignIds();
  return ids.map(id => Number(id));
}

export async function getCampaign(campaignId) {
  const contract = await getContract(true);
  const result = await contract.getCampaign(campaignId);
  return {
    campaignId: Number(campaignId),
    name: result.name,
    description: result.description,
    positionIds: result.positionIds.map(id => Number(id))
  };
}

export async function getPositionsByCampaign(campaignId) {
  const contract = await getContract(true);
  const positionIds = await contract.getPositionsByCampaign(campaignId);
  return positionIds.map(id => Number(id));
}

// ============================================
// POSITION FUNCTIONS (PositionId-based)
// ============================================

export async function addPosition(campaignId, positionName) {
  const contract = await getContract();
  const tx = await contract.addPosition(campaignId, positionName);
  const receipt = await tx.wait();
  // Extract positionId from event
  const event = receipt.logs?.find(log => {
    try {
      const parsed = contract.interface.parseLog(log);
      return parsed?.name === "PositionAdded";
    } catch { return false; }
  });
  if (event) {
    const parsed = contract.interface.parseLog(event);
    return parsed.args.positionId.toString();
  }
  // Fallback: get latest position count
  const count = await contract.getPositionCount();
  return count.toString();
}

export async function getPositionCount() {
  const contract = await getContract(true);
  const count = await contract.getPositionCount();
  return Number(count);
}

export async function getPositionIds() {
  const contract = await getContract(true);
  const ids = await contract.getPositionIds();
  return ids.map(id => Number(id));
}

export async function getPosition(positionId) {
  const contract = await getContract(true);
  const result = await contract.getPosition(positionId);
  return {
    positionId: Number(positionId),
    name: result.name,
    campaignId: Number(result.campaignId),
    active: result.active,
    ended: result.ended,
    winner: result.winner
  };
}

export async function getPositionStatus(positionId) {
  try {
    const contract = await getContract(true);
    const [position, candidates, voters] = await Promise.all([
      contract.getPosition(positionId).catch(() => null),
      contract.getCandidates(positionId).catch(() => []),
      contract.getVoters(positionId).catch(() => [])
    ]);
    
    if (!position) {
      return {
        positionId,
        candidateCount: 0,
        voterCount: 0,
        totalVotes: 0,
        active: false,
        ended: false
      };
    }
    
    const totalVotes = Array.isArray(candidates) 
      ? candidates.reduce((sum, c) => sum + Number(c.voteCount || 0), 0) 
      : 0;
    
    return {
      positionId,
      candidateCount: Array.isArray(candidates) ? candidates.length : 0,
      voterCount: Array.isArray(voters) ? voters.length : 0,
      totalVotes,
      active: position.active,
      ended: position.ended
    };
  } catch (e) {
    return {
      positionId,
      candidateCount: 0,
      voterCount: 0,
      totalVotes: 0,
      active: false,
      ended: false
    };
  }
}

// ============================================
// VOTER FUNCTIONS
// ============================================

export async function registerAsVoter(positionId) {
  const contract = await getContract();
  const tx = await contract.registerAsVoter(positionId);
  await tx.wait();
}

export async function getVoters(positionId) {
  const contract = await getContract(true);
  return await contract.getVoters(positionId);
}

export async function hasVoted(positionId, voterAddress) {
  const contract = await getContract(true);
  return await contract.hasVoted(positionId, voterAddress);
}

// ============================================
// CANDIDATE FUNCTIONS
// ============================================

export async function registerAsCandidate(positionId, name, description) {
  const contract = await getContract();
  const tx = await contract.registerAsCandidate(positionId, name, description);
  await tx.wait();
}

export async function getCandidates(positionId) {
  const contract = await getContract(true);
  return await contract.getCandidates(positionId);
}

// ============================================
// VOTING FUNCTIONS
// ============================================

export async function vote(positionId, candidateAddress) {
  const contract = await getContract();
  const tx = await contract.vote(positionId, candidateAddress);
  await tx.wait();
}

// ============================================
// ADMIN FUNCTIONS
// ============================================

export async function approveCandidate(positionId, candidateAddress) {
  const contract = await getContract();
  const tx = await contract.approveCandidate(positionId, candidateAddress);
  await tx.wait();
}

export async function approveCandidatesBulk(positionId, candidateAddresses) {
  const contract = await getContract();
  const tx = await contract.approveCandidatesBulk(positionId, candidateAddresses);
  await tx.wait();
}

export async function removeCandidate(positionId, candidateAddress) {
  const contract = await getContract();
  const tx = await contract.removeCandidate(positionId, candidateAddress);
  await tx.wait();
}

export async function removeVoter(positionId, voterAddress) {
  const contract = await getContract();
  const tx = await contract.removeVoter(positionId, voterAddress);
  await tx.wait();
}

export async function startPositionVoting(positionId) {
  const contract = await getContract();
  const tx = await contract.startPositionVoting(positionId);
  await tx.wait();
}

export async function endPositionVoting(positionId) {
  const contract = await getContract();
  const tx = await contract.endPositionVoting(positionId);
  await tx.wait();
}

// ============================================
// WINNER FUNCTIONS
// ============================================

export async function computeWinnerForPosition(positionId) {
  const contract = await getContract();
  const result = await contract.computeWinnerForPosition(positionId);
  return {
    winnerAddress: result.winnerAddress,
    winnerName: result.winnerName,
    winnerVotes: Number(result.winnerVotes)
  };
}

export async function getWinnerView(positionId) {
  const contract = await getContract(true);
  const result = await contract.getWinnerView(positionId);
  return {
    winnerAddress: result.winnerAddress,
    winnerName: result.winnerName,
    winnerVotes: Number(result.winnerVotes)
  };
}

// ============================================
// RESULT REPORT
// ============================================

export async function getResultReport() {
  const contract = await getContract(true);
  const result = await contract.getResultReport();
  return {
    positionIds: result.positionIds.map(id => Number(id)),
    winners: result.winners,
    winnerNames: result.winnerNames,
    winnerVotes: result.winnerVotes.map(v => Number(v)),
    totalCandidatesPerPosition: result.totalCandidatesPerPosition.map(c => Number(c)),
    totalVotersPerPosition: result.totalVotersPerPosition.map(v => Number(v))
  };
}

// ============================================
// SAMPLE DATA FUNCTIONS (Admin Only)
// ============================================

export async function addSampleCandidates(positionId, cAddrs, names, descs) {
  const contract = await getContract();
  const tx = await contract.addSampleCandidates(positionId, cAddrs, names, descs);
  await tx.wait();
}

export async function addSampleVoters(positionId, vAddrs) {
  const contract = await getContract();
  const tx = await contract.addSampleVoters(positionId, vAddrs);
  await tx.wait();
}

// ============================================
// OWNERSHIP FUNCTIONS
// ============================================

export async function fetchOwner() {
  const contract = await getContract(true);
  if (typeof contract.owner === "function") return await contract.owner();
  return "0x0000000000000000000000000000000000000000";
}

export async function transferOwnership(newOwner) {
  const contract = await getContract();
  const tx = await contract.transferOwnership(newOwner);
  await tx.wait();
}

// ============================================
// USER ROLE FUNCTIONS
// ============================================

export async function getUserRole(userAddress) {
  const contract = await getContract(true);
  return await contract.userRoles(userAddress);
}

export async function fetchMyRole() {
  try {
    const contract = await getContract(false);
    const myAddr = await getMyAddress();
    if (!myAddr) return 0;
    return await contract.userRoles(myAddr);
  } catch {
    return 0;
  }
}

// ============================================
// EVENT LISTENERS
// ============================================

export async function onCampaignCreated(callback) {
  const contract = await getContract(true);
  contract.on("CampaignCreated", (campaignId, campaignName) => {
    try { callback({ campaignId: Number(campaignId), campaignName }); } catch {}
  });
  return () => { try { contract.removeAllListeners("CampaignCreated"); } catch {} };
}

export async function onPositionAdded(callback) {
  const contract = await getContract(true);
  contract.on("PositionAdded", (campaignId, positionId, positionName) => {
    try { 
      callback({ 
        campaignId: Number(campaignId), 
        positionId: Number(positionId), 
        positionName 
      }); 
    } catch {}
  });
  return () => { try { contract.removeAllListeners("PositionAdded"); } catch {} };
}

export async function onPositionStarted(callback) {
  const contract = await getContract(true);
  contract.on("PositionStarted", (positionId) => {
    try { callback({ positionId: Number(positionId) }); } catch {}
  });
  return () => { try { contract.removeAllListeners("PositionStarted"); } catch {} };
}

export async function onPositionEnded(callback) {
  const contract = await getContract(true);
  contract.on("PositionEnded", (positionId) => {
    try { callback({ positionId: Number(positionId) }); } catch {}
  });
  return () => { try { contract.removeAllListeners("PositionEnded"); } catch {} };
}

export async function onVoted(callback) {
  const contract = await getContract(true);
  contract.on("Voted", (positionId, voter, candidate) => {
    try { callback({ positionId: Number(positionId), voter, candidate }); } catch {}
  });
  return () => { try { contract.removeAllListeners("Voted"); } catch {} };
}

export async function onCandidateApproved(callback) {
  const contract = await getContract(true);
  contract.on("CandidateApproved", (positionId, candidateAddress) => {
    try { callback({ positionId: Number(positionId), candidateAddress }); } catch {}
  });
  return () => { try { contract.removeAllListeners("CandidateApproved"); } catch {} };
}

export async function onCandidateRegistered(callback) {
  const contract = await getContract(true);
  contract.on("CandidateRegistered", (positionId, candidateAddress, name) => {
    try { callback({ positionId: Number(positionId), candidateAddress, name }); } catch {}
  });
  return () => { try { contract.removeAllListeners("CandidateRegistered"); } catch {} };
}

export async function onCandidateRemoved(callback) {
  const contract = await getContract(true);
  contract.on("CandidateRemoved", (positionId, candidateAddress) => {
    try { callback({ positionId: Number(positionId), candidateAddress }); } catch {}
  });
  return () => { try { contract.removeAllListeners("CandidateRemoved"); } catch {} };
}

export async function onVoterRegistered(callback) {
  const contract = await getContract(true);
  contract.on("VoterRegistered", (positionId, voter) => {
    try { callback({ positionId: Number(positionId), voter }); } catch {}
  });
  return () => { try { contract.removeAllListeners("VoterRegistered"); } catch {} };
}

export async function onVoterRemoved(callback) {
  const contract = await getContract(true);
  contract.on("VoterRemoved", (positionId, voter) => {
    try { callback({ positionId: Number(positionId), voter }); } catch {}
  });
  return () => { try { contract.removeAllListeners("VoterRemoved"); } catch {} };
}

export async function onWinnerDeclared(callback) {
  const contract = await getContract(true);
  contract.on("WinnerDeclared", (positionId, winner, name, votes) => {
    try { callback({ positionId: Number(positionId), winner, name, votes: Number(votes) }); } catch {}
  });
  return () => { try { contract.removeAllListeners("WinnerDeclared"); } catch {} };
}

export async function onSampleCandidatesAdded(callback) {
  const contract = await getContract(true);
  contract.on("SampleCandidatesAdded", (positionId, count) => {
    try { callback({ positionId: Number(positionId), count: Number(count) }); } catch {}
  });
  return () => { try { contract.removeAllListeners("SampleCandidatesAdded"); } catch {} };
}

export async function onSampleVotersAdded(callback) {
  const contract = await getContract(true);
  contract.on("SampleVotersAdded", (positionId, count) => {
    try { callback({ positionId: Number(positionId), count: Number(count) }); } catch {}
  });
  return () => { try { contract.removeAllListeners("SampleVotersAdded"); } catch {} };
}

// ============================================
// BACKWARD COMPATIBILITY (Deprecated - Use positionId versions)
// ============================================

// These functions are kept for backward compatibility but should be replaced
// with positionId-based versions in portals

export async function registerAsVoterPosition(positionId) {
  return registerAsVoter(positionId);
}

export async function getVotersPosition(positionId) {
  return getVoters(positionId);
}

export async function hasVotedPosition(positionId, voterAddress) {
  return hasVoted(positionId, voterAddress);
}

export async function registerAsCandidatePosition(positionId, name, description) {
  return registerAsCandidate(positionId, name, description);
}

export async function getCandidatesPosition(positionId) {
  return getCandidates(positionId);
}

export async function votePosition(positionId, candidateAddress) {
  return vote(positionId, candidateAddress);
}

export async function approveCandidatePosition(positionId, candidateAddress) {
  return approveCandidate(positionId, candidateAddress);
}

export async function removeCandidatePosition(positionId, candidateAddress) {
  return removeCandidate(positionId, candidateAddress);
}

export async function removeVoterPosition(positionId, voterAddress) {
  return removeVoter(positionId, voterAddress);
}
