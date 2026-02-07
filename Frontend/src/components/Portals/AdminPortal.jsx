import React, { useState, useEffect } from "react";
import { NavLink, useHistory } from "react-router-dom/cjs/react-router-dom.min";
import { 
  fetchOwner, 
  getMyAddress, 
  ensureConnected, 
  onAccountsChanged,
  createCampaign as createCampaignOnChain,
  getCampaignIds,
  getCampaign,
  addPosition,
  getPositionsByCampaign,
  getPosition,
  getCandidates,
  getVoters,
  approveCandidate,
  approveCandidatesBulk,
  removeCandidate,
  removeVoter,
  startPositionVoting,
  endPositionVoting,
  getWinnerView,
  computeWinnerForPosition,
  getPositionStatus,
  onPositionAdded,
  onPositionStarted,
  onPositionEnded,
  onVoted,
  onCandidateApproved,
  onCandidateRegistered,
  onCandidateRemoved
} from "../../eth/contract";
import { CampaignAPI } from "../../api";

const AdminPortal = () => {
  const history = useHistory();
  const [loading, setLoading] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [myAddress, setMyAddress] = useState("");
  
  // Campaign States
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [campaignPositions, setCampaignPositions] = useState([]);
  
  // Position States
  const [selectedPosition, setSelectedPosition] = useState(null); // { positionId, name }
  const [candidates, setCandidates] = useState([]);
  const [voters, setVoters] = useState([]);
  const [positionStats, setPositionStats] = useState({});
  const [winners, setWinners] = useState({});
  const [smartContractPositions, setSmartContractPositions] = useState([]); // positionId-based positions from smart contract
  
  // Modals
  const [showCreateCampaign, setShowCreateCampaign] = useState(false);
  const [newCampaign, setNewCampaign] = useState({ name: "", description: "" });
  const [showAddPosition, setShowAddPosition] = useState(false);
  const [newPositionName, setNewPositionName] = useState("");
  const [showBulkApprove, setShowBulkApprove] = useState(false);
  const [bulkApproveAddresses, setBulkApproveAddresses] = useState("");
  
  // Backend Auth
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        if (parsedUser.userType === "admin") {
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
      setLoading(true);
      const [campaignData, ownerAddr, myAddr] = await Promise.all([
        CampaignAPI.getById(selectedCampaign.id),
        fetchOwner().catch(() => "0x0000000000000000000000000000000000000000"),
        getMyAddress().catch(() => "")
      ]);
      
      const iOwn = String(ownerAddr).toLowerCase() === String(myAddr).toLowerCase();
      setIsOwner(iOwn);
      setMyAddress(myAddr || "");
      
      if (campaignData.success) {
        const backendPositions = campaignData.data.positions || [];
        setCampaignPositions(backendPositions);
        
        // Load smart contract positions for this campaign
        // First, we need to get campaignId from smart contract
        // Since backend and smart contract campaigns are separate, we'll match by name
        try {
          const campaignIds = await getCampaignIds();
          let smartContractCampaignId = null;
          
          // Find matching campaign in smart contract by name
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
          } else {
            setSmartContractPositions([]);
          }
        } catch (e) {
          console.error("Error loading smart contract positions:", e);
          setSmartContractPositions([]);
        }
      }
      
      // Load selected position data if any
      if (selectedPosition) {
        await loadPositionData(selectedPosition.positionId);
      }
    } catch (e) {
      console.error("Load campaign data error:", e);
    } finally {
      setLoading(false);
    }
  }

  async function loadPositionData(positionId) {
    try {
      const [cands, vtrs, stats] = await Promise.all([
        getCandidates(positionId).catch(() => []),
        isOwner ? getVoters(positionId).catch(() => []) : Promise.resolve([]),
        getPositionStatus(positionId).catch(() => ({}))
      ]);
      
      setCandidates(Array.isArray(cands) ? cands : []);
      setVoters(Array.isArray(vtrs) ? vtrs : []);
      setPositionStats(stats);
    } catch (e) {
      console.error("Load position data error:", e);
    }
  }

  useEffect(() => {
    if (isAuthenticated) {
      loadCampaigns();
      let offAccounts;
      offAccounts = onAccountsChanged(() => {
        loadCampaignData();
      });
      return () => {
        try { offAccounts && offAccounts(); } catch {}
      };
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (selectedCampaign) {
      loadCampaignData();
    }
  }, [selectedCampaign]);

  useEffect(() => {
    if (selectedPosition) {
      loadPositionData(selectedPosition.positionId);
    }
  }, [selectedPosition, isOwner]);

  const handleCreateCampaign = async () => {
    if (!newCampaign.name.trim()) {
      alert("Campaign name is required");
      return;
    }
    try {
      setLoading(true);
      // Create in backend
      await CampaignAPI.create(newCampaign);
      // Create in smart contract
      await createCampaignOnChain(newCampaign.name, newCampaign.description || "");
      setNewCampaign({ name: "", description: "" });
      setShowCreateCampaign(false);
      await loadCampaigns();
      alert("Campaign created successfully!");
    } catch (e) {
      alert(e?.message || "Failed to create campaign");
    } finally {
      setLoading(false);
    }
  };

  const handleAddPosition = async () => {
    if (!selectedCampaign) {
      alert("Please select a campaign first");
      return;
    }
    if (!newPositionName.trim()) {
      alert("Position name is required");
      return;
    }
    try {
      setLoading(true);
      // Find smart contract campaignId
      const campaignIds = await getCampaignIds();
      let smartContractCampaignId = null;
      
      for (const cId of campaignIds) {
        const scCampaign = await getCampaign(cId);
        if (scCampaign.name === selectedCampaign.name) {
          smartContractCampaignId = cId;
          break;
        }
      }
      
      if (!smartContractCampaignId) {
        // Create campaign in smart contract if not exists
        smartContractCampaignId = await createCampaignOnChain(selectedCampaign.name, selectedCampaign.description || "");
      }
      
      // Add to backend
      await CampaignAPI.addPosition(selectedCampaign.id, newPositionName.trim());
      // Add to smart contract
      await addPosition(smartContractCampaignId, newPositionName.trim());
      setNewPositionName("");
      setShowAddPosition(false);
      await loadCampaignData();
      alert("Position added successfully!");
    } catch (e) {
      alert(e?.message || "Failed to add position");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (addr) => {
    if (!selectedPosition) {
      alert("Please select a position first");
      return;
    }
    try {
      setLoading(true);
      await approveCandidate(selectedPosition.positionId, addr);
      await loadPositionData(selectedPosition.positionId);
      alert("Candidate approved");
    } catch (e) {
      alert(e?.message || "Failed to approve candidate");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkApprove = async () => {
    if (!selectedPosition) {
      alert("Please select a position first");
      return;
    }
    const addresses = bulkApproveAddresses.split(",").map(a => a.trim()).filter(a => a);
    if (addresses.length === 0) {
      alert("Please enter at least one address");
      return;
    }
    try {
      setLoading(true);
      await approveCandidatesBulk(selectedPosition.positionId, addresses);
      setBulkApproveAddresses("");
      setShowBulkApprove(false);
      await loadPositionData(selectedPosition.positionId);
      alert("Candidates approved in bulk!");
    } catch (e) {
      alert(e?.message || "Failed to approve candidates");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCandidate = async (addr) => {
    if (!selectedPosition) {
      alert("Please select a position first");
      return;
    }
    if (!confirm("Are you sure you want to remove this candidate?")) return;
    try {
      setLoading(true);
      await removeCandidate(selectedPosition.positionId, addr);
      await loadPositionData(selectedPosition.positionId);
      alert("Candidate removed");
    } catch (e) {
      alert(e?.message || "Failed to remove candidate");
    } finally {
      setLoading(false);
    }
  };

  const handleStartVoting = async () => {
    if (!selectedPosition) {
      alert("Please select a position first");
      return;
    }
    try {
      setLoading(true);
      await startPositionVoting(selectedPosition.positionId);
      await loadPositionData(selectedPosition.positionId);
      alert("Voting started for this position!");
    } catch (e) {
      alert(e?.message || "Failed to start voting");
    } finally {
      setLoading(false);
    }
  };

  const handleEndVoting = async () => {
    if (!selectedPosition) {
      alert("Please select a position first");
      return;
    }
    if (!confirm("Are you sure you want to end voting? This cannot be undone.")) return;
    try {
      setLoading(true);
      await endPositionVoting(selectedPosition.positionId);
      await loadPositionData(selectedPosition.positionId);
      alert("Voting ended for this position!");
    } catch (e) {
      alert(e?.message || "Failed to end voting");
    } finally {
      setLoading(false);
    }
  };

  const handleGetWinner = async () => {
    if (!selectedPosition) {
      alert("Please select a position first");
      return;
    }
    try {
      setLoading(true);
      const winner = await getWinnerView(selectedPosition.positionId);
      const positionKey = selectedPosition.positionId.toString();
      setWinners({ ...winners, [positionKey]: winner });
      if (winner.winnerAddress && winner.winnerAddress !== "0x0000000000000000000000000000000000000000") {
        alert(`Winner: ${winner.winnerName} with ${winner.winnerVotes} votes`);
      } else {
        alert("No winner yet. Please end voting first and compute winner.");
      }
    } catch (e) {
      alert(e?.message || "Failed to get winner");
    } finally {
      setLoading(false);
    }
  };

  const handleComputeWinner = async () => {
    if (!selectedPosition) {
      alert("Please select a position first");
      return;
    }
    try {
      setLoading(true);
      const winner = await computeWinnerForPosition(selectedPosition.positionId);
      const positionKey = selectedPosition.positionId.toString();
      setWinners({ ...winners, [positionKey]: winner });
      alert(`Winner computed: ${winner.winnerName} with ${winner.winnerVotes} votes`);
      await loadPositionData(selectedPosition.positionId);
    } catch (e) {
      alert(e?.message || "Failed to compute winner");
    } finally {
      setLoading(false);
    }
  };

  const connectWallet = async () => {
    try {
      await ensureConnected();
      const addr = await getMyAddress();
      setMyAddress(addr || "");
      await loadCampaignData();
    } catch (e) {
      alert(e?.message || "Failed to connect wallet");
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
      <div className="relative bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600">
        <div className="absolute inset-0 opacity-20" style={{backgroundImage: "radial-gradient(circle at 20% 20%, white 2px, transparent 2px)", backgroundSize: "24px 24px"}} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center shadow-strong">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-extrabold text-white tracking-tight">Admin Portal</h1>
                <p className="text-white/80">Manage campaigns, positions, and voting</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              {myAddress ? (
                <div className="px-3 py-2 rounded-lg bg-white/20 text-white text-sm font-medium border border-white/30">
                  {myAddress.slice(0, 6)}...{myAddress.slice(-4)}
                </div>
              ) : (
                <button onClick={connectWallet} className="bg-white text-emerald-700 px-4 py-2 rounded-lg hover:bg-emerald-50 transition duration-300 font-semibold shadow-soft">
                  Connect Wallet
                </button>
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
        {/* Campaign Management */}
        <div className="bg-white rounded-2xl shadow-strong border border-gray-100 p-6 mb-10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Campaign Management</h2>
            <div className="flex space-x-3">
              <button
                onClick={loadCampaigns}
                disabled={loading}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition duration-300 disabled:opacity-60"
              >
                Refresh
              </button>
              <button
                onClick={() => setShowCreateCampaign(true)}
                className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition duration-300"
              >
                Create Campaign
              </button>
            </div>
          </div>
          
          {/* Campaign Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Campaign</label>
            <select 
              value={selectedCampaign?.id || ""} 
              onChange={(e) => {
                const campaign = campaigns.find(c => c.id === parseInt(e.target.value));
                setSelectedCampaign(campaign || null);
                setSelectedPosition("");
              }}
              className="w-full bg-gray-50 rounded-md border border-gray-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200 py-2 px-3"
            >
              <option value="">-- Select Campaign --</option>
              {campaigns.map(campaign => (
                <option key={campaign.id} value={campaign.id}>{campaign.name}</option>
              ))}
            </select>
          </div>

          {selectedCampaign && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 mb-2">{selectedCampaign.name}</h3>
              {selectedCampaign.description && (
                <p className="text-sm text-gray-600 mb-3">{selectedCampaign.description}</p>
              )}
              <p className="text-sm text-gray-500">Positions: {campaignPositions.length}</p>
            </div>
          )}
        </div>

        {/* Position Management */}
        {selectedCampaign && (
          <div className="bg-white rounded-2xl shadow-strong border border-gray-100 p-6 mb-10">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">Position Management - {selectedCampaign.name}</h2>
              <button
                onClick={() => setShowAddPosition(true)}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition duration-300"
              >
                Add Position
              </button>
            </div>
            
            {/* Position Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Position</label>
              <select 
                value={selectedPosition?.positionId || ""} 
                onChange={(e) => {
                  const posId = parseInt(e.target.value);
                  const pos = smartContractPositions.find(p => p.positionId === posId);
                  setSelectedPosition(pos || null);
                }}
                className="w-full bg-gray-50 rounded-md border border-gray-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200 py-2 px-3"
              >
                <option value="">-- Select Position --</option>
                {smartContractPositions.map(pos => (
                  <option key={pos.positionId} value={pos.positionId}>{pos.name}</option>
                ))}
              </select>
            </div>

            {/* Position Actions */}
            {selectedPosition && (
              <div className="flex flex-wrap gap-3 mb-4">
                <button
                  onClick={handleStartVoting}
                  disabled={loading || !isOwner}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition duration-300"
                >
                  Start Voting
                </button>
                <button
                  onClick={handleEndVoting}
                  disabled={loading || !isOwner}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-60 transition duration-300"
                >
                  End Voting
                </button>
                <button
                  onClick={handleGetWinner}
                  disabled={loading}
                  className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 disabled:opacity-60 transition duration-300"
                >
                  View Winner
                </button>
                <button
                  onClick={handleComputeWinner}
                  disabled={loading || !isOwner}
                  className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-60 transition duration-300"
                >
                  Compute Winner
                </button>
              </div>
            )}

            {!isOwner && selectedPosition && (
              <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
                ⚠️ Connect with the contract owner wallet to perform admin actions.
              </div>
            )}
          </div>
        )}

        {/* Candidates Section */}
        {selectedPosition && (
          <div className="bg-white rounded-2xl shadow-strong border border-gray-100 mb-10">
            <div className="px-6 py-5 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Candidates - {selectedPosition.name}</h2>
                <p className="text-sm text-gray-600 mt-1">Manage candidates for this position</p>
              </div>
              {isOwner && (
                <button
                  onClick={() => setShowBulkApprove(true)}
                  disabled={loading}
                  className="bg-green-600 text-white px-3 py-2 rounded-lg hover:bg-green-700 disabled:opacity-60 text-sm"
                >
                  Bulk Approve
                </button>
              )}
            </div>
            <div className="p-6 space-y-4">
              {Array.isArray(candidates) && candidates.length > 0 ? candidates.map((c, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <p className="font-medium text-gray-900">{c.name}</p>
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${c.approved ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                        {c.approved ? 'Approved' : 'Pending'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 break-words mb-2">{c.description}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-gray-500">
                      <p><span className="font-medium">Address:</span> {c.candidateAddress}</p>
                      <p><span className="font-medium">Votes:</span> {String(c.voteCount || 0)}</p>
                    </div>
                  </div>
                  {isOwner && (
                    <div className="flex flex-col space-y-2 ml-4">
                      {!c.approved && (
                        <button 
                          disabled={loading} 
                          onClick={() => handleApprove(c.candidateAddress)} 
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-md disabled:opacity-60 transition text-sm font-medium"
                        >
                          Approve
                        </button>
                      )}
                      <button 
                        disabled={loading} 
                        onClick={() => handleRemoveCandidate(c.candidateAddress)} 
                        className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-md disabled:opacity-60 transition text-sm font-medium"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              )) : (
                <div className="text-center py-8">
                  <p className="text-gray-600">No candidates found for this position.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Winner Display */}
        {selectedPosition && winners[selectedPosition.positionId?.toString()] && winners[selectedPosition.positionId?.toString()].winnerAddress && winners[selectedPosition.positionId?.toString()].winnerAddress !== "0x0000000000000000000000000000000000000000" && (
          <div className="bg-white rounded-2xl shadow-strong border border-gray-100 p-6 mb-10">
            <h2 className="text-xl font-bold text-gray-900 mb-3">🏆 Winner - {selectedPosition.name}</h2>
            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg p-4 border border-yellow-200">
              <div className="font-bold text-lg text-gray-900">{winners[selectedPosition.positionId.toString()].winnerName}</div>
              <div className="text-xs text-gray-500 break-words mt-1">{winners[selectedPosition.positionId.toString()].winnerAddress}</div>
              <div className="text-sm font-semibold text-yellow-700 mt-1">
                🗳️ {winners[selectedPosition.positionId.toString()].winnerVotes} Votes
              </div>
            </div>
          </div>
        )}

        {/* Create Campaign Modal */}
        {showCreateCampaign && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-strong border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Create New Campaign</h3>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Campaign Name *</label>
                <input
                  type="text"
                  value={newCampaign.name}
                  onChange={(e) => setNewCampaign({...newCampaign, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="Enter campaign name"
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={newCampaign.description}
                  onChange={(e) => setNewCampaign({...newCampaign, description: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="Enter campaign description"
                  rows="3"
                />
              </div>
              <div className="flex space-x-4">
                <button
                  onClick={() => { setShowCreateCampaign(false); setNewCampaign({ name: "", description: "" }); }}
                  className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition duration-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateCampaign}
                  disabled={loading}
                  className="flex-1 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition duration-300 disabled:opacity-60"
                >
                  {loading ? 'Creating...' : 'Create Campaign'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Position Modal */}
        {showAddPosition && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-strong border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Add Position to Campaign</h3>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Position Name *</label>
                <input
                  type="text"
                  value={newPositionName}
                  onChange={(e) => setNewPositionName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="Enter position name"
                />
              </div>
              <div className="flex space-x-4">
                <button
                  onClick={() => { setShowAddPosition(false); setNewPositionName(""); }}
                  className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition duration-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddPosition}
                  disabled={loading}
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition duration-300 disabled:opacity-60"
                >
                  {loading ? 'Adding...' : 'Add Position'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Approve Modal */}
        {showBulkApprove && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-strong border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Bulk Approve Candidates</h3>
              <p className="text-sm text-gray-600 mb-4">Enter addresses separated by commas</p>
              <textarea
                value={bulkApproveAddresses}
                onChange={(e) => setBulkApproveAddresses(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 mb-4"
                placeholder="0x123..., 0x456..., 0x789..."
                rows="4"
              />
              <div className="flex space-x-4">
                <button
                  onClick={() => { setShowBulkApprove(false); setBulkApproveAddresses(""); }}
                  className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition duration-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkApprove}
                  disabled={loading}
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition duration-300 disabled:opacity-60"
                >
                  {loading ? 'Approving...' : 'Approve All'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPortal;
