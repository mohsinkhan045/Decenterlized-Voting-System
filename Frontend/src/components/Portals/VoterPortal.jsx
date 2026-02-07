import React, { useState, useEffect } from "react";
import { NavLink, useHistory } from "react-router-dom/cjs/react-router-dom.min";
import { 
  registerAsVoter,
  vote,
  hasVoted,
  getCandidates,
  getMyAddress,
  ensureConnected,
  onAccountsChanged,
  onVoted,
  onPositionStarted,
  onPositionEnded,
  getWinnerView,
  getUserRole,
  getCampaignIds,
  getCampaign,
  getPositionsByCampaign,
  getPosition
} from "../../eth/contract";
import { CampaignAPI } from "../../api";

const VoterPortal = () => {
  const history = useHistory();
  const [showVoteModal, setShowVoteModal] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [myAddress, setMyAddress] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  
  // Campaign & Position States
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [campaignPositions, setCampaignPositions] = useState([]);
  const [smartContractPositions, setSmartContractPositions] = useState([]);
  const [positionCandidates, setPositionCandidates] = useState({});
  const [positionVotedStatus, setPositionVotedStatus] = useState({});
  const [positionWinners, setPositionWinners] = useState({});
  const [selectedPositionForVote, setSelectedPositionForVote] = useState(null); // { positionId, name }
  
  // Backend Auth
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isVoterRegistered, setIsVoterRegistered] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        if (parsedUser.userType === "voter") {
          setIsAuthenticated(true);
        } else {
          history.push("/");
        }
      } catch (e) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        history.push("/login");
      }
    } else {
      history.push("/login");
    }
  }, [history]);

  async function loadCampaigns() {
    try {
      const data = await CampaignAPI.getAll();
      setCampaigns(data.data || []);
    } catch (e) {
      console.error("Load campaigns error:", e);
    }
  }

  async function loadCampaignData() {
    if (!selectedCampaign) return;
    
    try {
      const campaignData = await CampaignAPI.getById(selectedCampaign.id);
      if (campaignData.success) {
        const backendPositions = campaignData.data.positions || [];
        setCampaignPositions(backendPositions);
        
        // Load smart contract positions for this campaign
        try {
          const campaignIds = await getCampaignIds();
          let smartContractCampaignId = null;
          
          for (const cId of campaignIds) {
            const scCampaign = await getCampaign(cId);
            if (scCampaign.name === selectedCampaign.name) {
              smartContractCampaignId = cId;
              break;
            }
          }
          
          if (smartContractCampaignId) {
            const positionIds = await getPositionsByCampaign(smartContractCampaignId);
            const positionsWithDetails = await Promise.all(
              positionIds.map(async (pId) => {
                const pos = await getPosition(pId);
                return { positionId: pId, name: pos.name, ...pos };
              })
            );
            setSmartContractPositions(positionsWithDetails);
            
            // Load candidates and vote status for each position
            if (myAddress) {
              await loadAllPositionsData(positionsWithDetails);
            }
          } else {
            setSmartContractPositions([]);
          }
        } catch (e) {
          console.error("Error loading smart contract positions:", e);
          setSmartContractPositions([]);
        }
      }
    } catch (e) {
      console.error("Load campaign data error:", e);
    }
  }

  async function loadAllPositionsData(positions) {
    const candidatesMap = {};
    const votedMap = {};
    const winnersMap = {};
    const updatedPositions = [];
    
    for (const position of positions) {
      try {
        const [cands, voted, positionStatus] = await Promise.all([
          getCandidates(position.positionId).catch(() => []),
          hasVoted(position.positionId, myAddress).catch(() => false),
          getPosition(position.positionId).catch(() => null)
        ]);
        
        const positionKey = position.positionId.toString();
        candidatesMap[positionKey] = Array.isArray(cands) ? cands : [];
        votedMap[positionKey] = voted;
        
        // Update position with status
        const updatedPosition = {
          ...position,
          active: positionStatus?.active ?? position.active ?? false,
          ended: positionStatus?.ended ?? position.ended ?? false
        };
        updatedPositions.push(updatedPosition);
        
        // Try to load winner if position is ended
        if (positionStatus && positionStatus.ended) {
          try {
            const winner = await getWinnerView(position.positionId);
            if (winner.winnerAddress && winner.winnerAddress !== "0x0000000000000000000000000000000000000000") {
              winnersMap[positionKey] = winner;
            }
          } catch {}
        }
      } catch (e) {
        console.error(`Error loading data for position ${position.positionId}:`, e);
        // Still add position even if error
        updatedPositions.push(position);
      }
    }
    
    setPositionCandidates(candidatesMap);
    setPositionVotedStatus(votedMap);
    setPositionWinners(winnersMap);
    setSmartContractPositions(updatedPositions);
  }

  async function load() {
    try {
      const addr = await getMyAddress().catch(() => "");
      setMyAddress(addr || "");
      
      if (addr) {
        const role = await getUserRole(addr).catch(() => 0);
        setIsVoterRegistered(role === 1 || role === 2); // Voter or Candidate role
        
        if (selectedCampaign) {
          await loadCampaignData();
        }
      }
    } catch (e) {
      console.error("Load error:", e);
    }
  }

  useEffect(() => {
    if (isAuthenticated) {
      loadCampaigns();
      let offVoted, offPositionStarted, offPositionEnded, offAccounts;
      (async () => { 
        offVoted = await onVoted(() => {
          if (selectedCampaign) loadCampaignData();
        });
        offPositionStarted = await onPositionStarted(() => {
          if (selectedCampaign) loadCampaignData();
        });
        offPositionEnded = await onPositionEnded(() => {
          if (selectedCampaign) loadCampaignData();
        });
        offAccounts = onAccountsChanged(() => load());
      })();
      return () => { 
        try { offVoted && offVoted(); } catch {}
        try { offPositionStarted && offPositionStarted(); } catch {}
        try { offPositionEnded && offPositionEnded(); } catch {}
        try { offAccounts && offAccounts(); } catch {}
      };
    }
  }, [isAuthenticated]);

  useEffect(() => {
    // Clear data when campaign changes
    if (selectedCampaign) {
      setPositionCandidates({});
      setPositionVotedStatus({});
      setPositionWinners({});
      setSmartContractPositions([]);
      setCampaignPositions([]);
      
      // Load new campaign data
      if (myAddress) {
        loadCampaignData();
      }
    } else {
      // Clear all data if no campaign selected
      setPositionCandidates({});
      setPositionVotedStatus({});
      setPositionWinners({});
      setSmartContractPositions([]);
      setCampaignPositions([]);
    }
  }, [selectedCampaign, myAddress]);

  const handleVote = async (position, candidateAddress) => {
    // position is now { positionId, name } or positionId number
    const positionId = position.positionId || position;
    const positionName = position.name || position;
    
    // Check if position is ended
    if (position.ended) {
      alert("Voting has ended for this position. You cannot vote anymore.");
      return;
    }
    
    // Check if position is active
    if (!position.active) {
      alert("Voting has not started for this position yet.");
      return;
    }
    
    // Check if voter is registered for this position
    let isRegistered = false;
    try {
      await hasVoted(positionId, myAddress);
      isRegistered = true; // If hasVoted doesn't throw, voter is registered
    } catch (e) {
      // Voter not registered, register first
      try {
        setRegistering(true);
        await registerAsVoter(positionId);
        isRegistered = true;
        alert(`Registered as voter for ${positionName}. Now you can vote.`);
      } catch (regError) {
        alert(regError?.message || "Please register as voter first for this position.");
        setRegistering(false);
        return;
      } finally {
        setRegistering(false);
      }
    }
    
    if (isRegistered) {
      setSelectedCandidate({ position: positionId, positionName, candidateAddress });
      setShowVoteModal(true);
    }
  };

  const confirmVote = async () => {
    if (!selectedCandidate) {
      alert("No candidate selected!");
      return;
    }
    
    try {
      setLoading(true);
      await vote(selectedCandidate.position, selectedCandidate.candidateAddress);
      const positionKey = selectedCandidate.position.toString();
      setPositionVotedStatus(prev => ({
        ...prev,
        [positionKey]: true
      }));
      alert("Vote cast successfully! Thank you for voting.");
      await loadCampaignData();
    } catch (e) {
      console.error("Vote casting error:", e);
      const errorMsg = e?.message || "Failed to cast vote";
      if (errorMsg.includes("Not registered")) {
        // Try to register and vote again
        try {
          await registerAsVoter(selectedCandidate.position);
          await vote(selectedCandidate.position, selectedCandidate.candidateAddress);
          const positionKey = selectedCandidate.position.toString();
          setPositionVotedStatus(prev => ({
            ...prev,
            [positionKey]: true
          }));
          alert("Registered and voted successfully!");
          await loadCampaignData();
        } catch (retryError) {
          alert(retryError?.message || "Failed to register and vote");
        }
      } else {
        alert(errorMsg);
      }
    } finally {
      setLoading(false);
      setShowVoteModal(false);
      setSelectedCandidate(null);
    }
  };

  const connectWallet = async () => {
    try {
      setIsConnecting(true);
      await ensureConnected();
      const addr = await getMyAddress();
      setMyAddress(addr || "");
      await load();
    } catch (e) {
      alert(e?.message || "Failed to connect wallet");
    } finally {
      setIsConnecting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    history.push("/");
  };

  if (!isAuthenticated) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="relative bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600">
        <div className="absolute inset-0 opacity-20" style={{backgroundImage: "radial-gradient(circle at 20% 20%, white 2px, transparent 2px)", backgroundSize: "24px 24px"}} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center shadow-strong">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-extrabold text-white tracking-tight">Voter Portal</h1>
                <p className="text-white/80">Cast your vote for the best candidates</p>
              </div>
            </div>
            <div className="flex space-x-4">
              {!myAddress ? (
                <button
                  onClick={connectWallet}
                  disabled={isConnecting}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition duration-300 disabled:opacity-60"
                >
                  {isConnecting ? "Connecting..." : "Connect Wallet"}
                </button>
              ) : (
                <div className="px-3 py-2 rounded-md bg-blue-100 text-blue-800 text-sm font-medium">
                  {myAddress.slice(0, 6)}...{myAddress.slice(-4)}
                </div>
              )}
              <button 
                onClick={handleLogout}
                className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition duration-300 shadow-soft"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Campaign Selection */}
        <div className="bg-white rounded-2xl shadow-strong border border-gray-100 p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Select Campaign</h2>
          <p className="text-gray-600 mb-6">Choose a campaign to vote in:</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {campaigns.map(campaign => (
              <div 
                key={campaign.id} 
                className={`border rounded-lg p-4 cursor-pointer transition duration-300 ${
                  selectedCampaign?.id === campaign.id 
                    ? 'border-indigo-400 bg-indigo-50' 
                    : 'border-gray-200 hover:border-indigo-400'
                }`}
                onClick={() => {
                  // Clear previous campaign data
                  setPositionCandidates({});
                  setPositionVotedStatus({});
                  setPositionWinners({});
                  setSmartContractPositions([]);
                  setCampaignPositions([]);
                  
                  // Set new campaign and load its data
                  setSelectedCampaign(campaign);
                  // loadCampaignData will be called by useEffect
                }}
              >
                <h4 className="font-medium text-gray-900">{campaign.name}</h4>
                {campaign.description && (
                  <p className="text-sm text-gray-600 mt-1">{campaign.description}</p>
                )}
                <p className="text-xs text-gray-500 mt-2">Positions: {campaign.position_count || 0}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Positions and Voting */}
        {selectedCampaign && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-strong border border-gray-100 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Positions in {selectedCampaign.name}
              </h2>
              <p className="text-gray-600 mb-6">
                You can vote in each position. You can only vote once per position.
              </p>
            </div>

            {smartContractPositions.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-strong border border-gray-100 p-8 text-center">
                <p className="text-gray-600">No positions available in this campaign yet.</p>
              </div>
            ) : (
              smartContractPositions.map(position => {
                const positionKey = position.positionId.toString();
                const candidates = positionCandidates[positionKey] || [];
                const hasVoted = positionVotedStatus[positionKey] || false;
                const winner = positionWinners[positionKey];
                const approvedCandidates = candidates.filter(c => c.approved);
                const isEnded = position.ended || false;
                const isActive = position.active || false;
                
                return (
                  <div key={position.positionId} className="bg-white rounded-2xl shadow-strong border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-gray-900">{position.name}</h3>
                      <div className="flex items-center gap-2">
                        {isEnded && (
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                            Voting Ended
                          </span>
                        )}
                        {!isEnded && isActive && (
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                            Voting Active
                          </span>
                        )}
                        {!isEnded && !isActive && (
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                            Not Started
                          </span>
                        )}
                        {hasVoted && (
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                            ✓ Voted
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Winner Display - Show if voting ended */}
                    {isEnded && winner && (
                      <div className="mb-4 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg p-4 border border-yellow-200">
                        <div className="font-bold text-lg text-gray-900">🏆 Winner: {winner.winnerName}</div>
                        <div className="text-xs text-gray-500 break-words mt-1">{winner.winnerAddress}</div>
                        <div className="text-sm font-semibold text-yellow-700 mt-1">
                          🗳️ {winner.winnerVotes} Votes
                        </div>
                        <p className="text-xs text-gray-600 mt-2">Voting has ended for this position.</p>
                      </div>
                    )}
                    
                    {/* Show message if ended but no winner yet */}
                    {isEnded && !winner && (
                      <div className="mb-4 bg-gray-50 rounded-lg p-4 border border-gray-200">
                        <p className="text-gray-600">Voting has ended for this position. Winner will be announced soon.</p>
                      </div>
                    )}

                    {/* Candidates */}
                    {approvedCandidates.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {approvedCandidates.map((c, idx) => (
                          <div key={idx} className="group bg-gray-50 rounded-xl border border-gray-100 overflow-hidden transition-transform hover:-translate-y-0.5">
                            <div className="h-1 w-full bg-gradient-to-r from-indigo-500 to-cyan-500" />
                            <div className="p-4">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="font-bold text-gray-900">{c.name}</h4>
                                <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                  Approved
                                </span>
                              </div>
                              <p className="text-sm text-gray-600 mb-3">{c.description}</p>
                              <div className="flex items-center justify-between mb-3">
                                <div className="text-sm text-gray-500">
                                  <span className="font-medium">{String(c.voteCount || 0)}</span> votes
                                </div>
                                <div className="text-xs text-gray-400">
                                  {c.candidateAddress?.slice(0, 6)}...{c.candidateAddress?.slice(-4)}
                                </div>
                              </div>
                              {!myAddress ? (
                                <button
                                  disabled
                                  className="w-full bg-gray-300 text-gray-600 px-4 py-2 rounded-lg cursor-not-allowed text-sm"
                                >
                                  Connect Wallet
                                </button>
                              ) : isEnded ? (
                                <button
                                  disabled
                                  className="w-full bg-gray-300 text-gray-600 px-4 py-2 rounded-lg cursor-not-allowed text-sm"
                                >
                                  Voting Ended
                                </button>
                              ) : !isActive ? (
                                <button
                                  disabled
                                  className="w-full bg-gray-300 text-gray-600 px-4 py-2 rounded-lg cursor-not-allowed text-sm"
                                >
                                  Voting Not Started
                                </button>
                              ) : hasVoted ? (
                                <button
                                  disabled
                                  className="w-full bg-gray-300 text-gray-600 px-4 py-2 rounded-lg cursor-not-allowed text-sm"
                                >
                                  Already Voted ✓
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleVote(position, c.candidateAddress)}
                                  className="w-full bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition duration-300 text-sm font-medium"
                                >
                                  Vote Now
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-600">
                        <p>No approved candidates available for this position yet.</p>
                        {!myAddress && (
                          <p className="text-sm text-gray-500 mt-2">Please connect your wallet first.</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Vote Confirmation Modal */}
        {showVoteModal && selectedCandidate && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fadeInUp">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-strong border border-gray-100">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/>
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900">Confirm Your Vote</h3>
              </div>
              {selectedCandidate.positionName && (
                <p className="text-sm text-gray-500 mb-2">Position: <span className="font-semibold">{selectedCandidate.positionName}</span></p>
              )}
              <p className="text-sm text-gray-500 mb-6">This action cannot be undone. Are you sure?</p>
              <div className="flex space-x-4">
                <button
                  onClick={() => { setShowVoteModal(false); setSelectedCandidate(null); }}
                  className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition duration-300"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmVote}
                  disabled={loading}
                  className="flex-1 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition duration-300 disabled:opacity-60"
                >
                  {loading ? 'Voting...' : 'Confirm Vote'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VoterPortal;
