import React, { useEffect, useState } from "react";
import { NavLink, useHistory } from "react-router-dom/cjs/react-router-dom.min";
import { 
  registerAsCandidate,
  getCandidates,
  getMyAddress,
  ensureConnected,
  onAccountsChanged,
  onVoted,
  onCandidateApproved,
  onCandidateRegistered,
  onCandidateRemoved,
  fetchMyRole,
  getWinnerView,
  getCampaignIds,
  getCampaign,
  getPositionsByCampaign,
  getPosition
} from "../../eth/contract";
import { CampaignAPI } from "../../api";

const CandidatePortal = () => {
  const history = useHistory();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingOnChain, setCreatingOnChain] = useState(false);
  const [newCandidate, setNewCandidate] = useState({
    campaignId: "",
    position: "",
    name: "",
    description: ""
  });

  const [myAddress, setMyAddress] = useState("");
  const [myRecord, setMyRecord] = useState(null);
  const [myRole, setMyRole] = useState(0);
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [campaignPositions, setCampaignPositions] = useState([]);
  const [selectedPosition, setSelectedPosition] = useState(null); // { positionId, name }
  const [selectedCampaignForForm, setSelectedCampaignForForm] = useState(null);
  const [formPositions, setFormPositions] = useState([]);
  const [smartContractPositions, setSmartContractPositions] = useState([]);
  const [winner, setWinner] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);

  // Backend Auth
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        if (parsedUser.userType === "candidate") {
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
            
            // Load positions for form if campaign selected in form
            if (selectedCampaignForForm?.id === selectedCampaign.id) {
              setFormPositions(positionsWithDetails);
            }
          } else {
            setSmartContractPositions([]);
          }
        } catch (e) {
          console.error("Error loading smart contract positions:", e);
          setSmartContractPositions([]);
        }
      }
      
      // Load my record if position selected
      if (selectedPosition) {
        await loadMyRecord();
      }
    } catch (e) {
      console.error("Load campaign data error:", e);
    }
  }
  
  async function loadFormPositions(campaignId) {
    try {
      const campaignData = await CampaignAPI.getById(campaignId);
      if (campaignData.success) {
        const campaign = campaignData.data;
        
        // Load smart contract positions
        try {
          const campaignIds = await getCampaignIds();
          let smartContractCampaignId = null;
          
          for (const cId of campaignIds) {
            const scCampaign = await getCampaign(cId);
            if (scCampaign.name === campaign.name) {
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
            setFormPositions(positionsWithDetails);
          } else {
            setFormPositions([]);
          }
        } catch (e) {
          console.error("Error loading smart contract positions:", e);
          setFormPositions([]);
        }
      }
    } catch (e) {
      console.error("Error loading positions:", e);
      setFormPositions([]);
    }
  }

  async function loadMyRecord() {
    if (!selectedPosition || !myAddress) return;
    
    try {
      const cands = await getCandidates(selectedPosition.positionId).catch(() => []);
      const mine = Array.isArray(cands) 
        ? cands.find(c => String(c.candidateAddress).toLowerCase() === String(myAddress).toLowerCase()) 
        : null;
      setMyRecord(mine || null);
      
      // Load winner if available
      try {
        const winnerData = await getWinnerView(selectedPosition.positionId);
        if (winnerData.winnerAddress && winnerData.winnerAddress !== "0x0000000000000000000000000000000000000000") {
          setWinner(winnerData);
        }
      } catch {}
    } catch (e) {
      console.error("Load my record error:", e);
    }
  }

  async function load() {
    try {
      const addr = await getMyAddress().catch(() => "");
      setMyAddress(addr || "");
      
      if (addr) {
        const role = await fetchMyRole().catch(() => 0);
        setMyRole(role || 0);
      }
      
      if (selectedPosition) {
        await loadMyRecord();
      }
    } catch (e) {
      console.error("Load error:", e);
    }
  }

  useEffect(() => {
    if (isAuthenticated) {
      loadCampaigns();
      let offVoted, offApproved, offRegistered, offRemoved, offAccounts;
      (async () => {
        offVoted = await onVoted(() => load());
        offApproved = await onCandidateApproved(() => load());
        offRegistered = await onCandidateRegistered(() => load());
        offRemoved = await onCandidateRemoved(() => load());
        offAccounts = onAccountsChanged(() => load());
      })();
      return () => {
        try { offVoted && offVoted(); } catch {}
        try { offApproved && offApproved(); } catch {}
        try { offRegistered && offRegistered(); } catch {}
        try { offRemoved && offRemoved(); } catch {}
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
    if (selectedPosition && myAddress) {
      loadMyRecord();
    }
  }, [selectedPosition, myAddress]);

  const handleCreateCandidate = async (e) => {
    e.preventDefault();
    
    if (!newCandidate.name || newCandidate.name.trim() === "") {
      alert("Please enter your name");
      return;
    }
    
    if (!newCandidate.description || newCandidate.description.trim() === "") {
      alert("Please enter your description");
      return;
    }
    
    if (!newCandidate.campaignId || newCandidate.campaignId === "") {
      alert("Please select a campaign");
      return;
    }
    
    if (!newCandidate.position || newCandidate.position === "") {
      alert("Please select a position");
      return;
    }
    
    try {
      setCreatingOnChain(true);
      // newCandidate.position is now positionId (number)
      const positionId = parseInt(newCandidate.position);
      await registerAsCandidate(
        positionId,
        newCandidate.name.trim(),
        newCandidate.description.trim()
      );
      alert("Successfully registered as candidate! Please wait for admin approval.");
      setShowCreateModal(false);
      setNewCandidate({ campaignId: "", position: "", name: "", description: "" });
      await load();
    } catch (e) {
      console.error("Registration error:", e);
      alert(e?.message || "Failed to register as candidate");
    } finally {
      setCreatingOnChain(false);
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

  const handleInputChange = async (e) => {
    const { name, value } = e.target;
    setNewCandidate({
      ...newCandidate,
      [name]: value
    });
    
    // When campaign changes, load positions
    if (name === 'campaignId') {
      const campaign = campaigns.find(c => c.id === parseInt(value));
      setSelectedCampaignForForm(campaign || null);
      setNewCandidate(prev => ({ ...prev, position: "" }));
      
      if (campaign) {
        await loadFormPositions(campaign.id);
      } else {
        setFormPositions([]);
      }
    }
    
    // When position changes, update selected position
    if (name === 'position') {
      const posId = parseInt(value);
      const pos = formPositions.find(p => p.positionId === posId);
      setSelectedPosition(pos || null);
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-extrabold text-white tracking-tight">Candidate Portal</h1>
                <p className="text-white/80">Register and manage your candidacy</p>
              </div>
            </div>
            <div className="flex space-x-4">
              {!myAddress ? (
                <button
                  onClick={connectWallet}
                  disabled={isConnecting}
                  className="bg-white text-indigo-700 px-4 py-2 rounded-lg hover:bg-indigo-50 transition duration-300 font-semibold shadow-soft disabled:opacity-60"
                >
                  {isConnecting ? "Connecting..." : "Connect Wallet"}
                </button>
              ) : (
                <div className="px-3 py-2 rounded-lg bg-white/20 text-white text-sm font-medium border border-white/30">
                  {myAddress.slice(0, 6)}...{myAddress.slice(-4)}
                </div>
              )}
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-white text-indigo-700 px-4 py-2 rounded-lg hover:bg-indigo-50 transition duration-300 font-semibold shadow-soft"
              >
                Register as Candidate
              </button>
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
        {/* View Status Section */}
        <div className="bg-white rounded-2xl shadow-strong border border-gray-100 p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">View Your Candidacy Status</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Campaign</label>
              <select 
                value={selectedCampaign?.id || ""} 
                onChange={(e) => {
                  const campaign = campaigns.find(c => c.id === parseInt(e.target.value));
                  setSelectedCampaign(campaign || null);
                  setSelectedPosition("");
                  setMyRecord(null);
                }}
                className="w-full bg-gray-50 rounded-md border border-gray-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200 py-2 px-3"
              >
                <option value="">-- Select Campaign --</option>
                {campaigns.map(campaign => (
                  <option key={campaign.id} value={campaign.id}>{campaign.name}</option>
                ))}
              </select>
            </div>
            
            {selectedCampaign && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Position</label>
                <select 
                  value={selectedPosition?.positionId || ""} 
                  onChange={(e) => {
                    const posId = parseInt(e.target.value);
                    const pos = smartContractPositions.find(p => p.positionId === posId);
                    setSelectedPosition(pos || null);
                    if (pos) {
                      loadMyRecord();
                    }
                  }}
                  className="w-full bg-gray-50 rounded-md border border-gray-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200 py-2 px-3"
                >
                  <option value="">-- Select Position --</option>
                  {smartContractPositions.map(pos => (
                    <option key={pos.positionId} value={pos.positionId}>{pos.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* My Status */}
          {selectedPosition && (
            <div className="mt-6">
              {myRecord ? (
                <div className="space-y-1 text-sm text-gray-700 bg-gray-50 p-4 rounded-lg">
                  <div><span className="font-semibold">Campaign:</span> {selectedCampaign?.name}</div>
                  <div><span className="font-semibold">Position:</span> {selectedPosition.name}</div>
                  <div><span className="font-semibold">Name:</span> {myRecord.name}</div>
                  <div><span className="font-semibold">Description:</span> {myRecord.description}</div>
                  <div><span className="font-semibold">Approved:</span> {String(myRecord.approved)}</div>
                  <div><span className="font-semibold">Vote Count:</span> {String(myRecord.voteCount || 0)}</div>
                </div>
              ) : (
                <div className="text-gray-600 bg-gray-50 p-4 rounded-lg">
                  You are not registered as a candidate for this position yet.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Winner Display */}
        {winner && selectedPosition && winner.winnerAddress && winner.winnerAddress !== "0x0000000000000000000000000000000000000000" && (
          <div className="bg-white rounded-2xl shadow-strong border border-gray-100 p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-3">🏆 Winner - {selectedPosition.name}</h2>
            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg p-4 border border-yellow-200">
              <div className="font-bold text-lg text-gray-900">{winner.winnerName}</div>
              <div className="text-xs text-gray-500 break-words mt-1">{winner.winnerAddress}</div>
              <div className="text-sm font-semibold text-yellow-700 mt-1">
                🗳️ {winner.winnerVotes} Votes
              </div>
            </div>
          </div>
        )}

        {/* Register Candidate Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fadeInUp">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-strong border border-gray-100">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0 3.866-3.134 7-7 7M5 18l-3 3m16-7a4 4 0 10-8 0 4 4 0 008 0z"/>
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900">Register as Candidate</h3>
              </div>
              <form onSubmit={handleCreateCandidate}>
                <div className="mb-4">
                  <label htmlFor="campaignId" className="block text-sm font-medium text-gray-700 mb-2">
                    Select Campaign *
                  </label>
                  <select
                    id="campaignId"
                    name="campaignId"
                    required
                    value={newCandidate.campaignId}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="">Choose a campaign...</option>
                    {campaigns.map(campaign => (
                      <option key={campaign.id} value={campaign.id}>
                        {campaign.name}
                      </option>
                    ))}
                  </select>
                </div>

                {newCandidate.campaignId && (
                  <div className="mb-4">
                    <label htmlFor="position" className="block text-sm font-medium text-gray-700 mb-2">
                      Select Position *
                    </label>
                    <select
                      id="position"
                      name="position"
                      required
                      value={newCandidate.position}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="">Choose a position...</option>
                      {formPositions.map(pos => (
                        <option key={pos.positionId} value={pos.positionId}>{pos.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="mb-4">
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                    Candidate Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    value={newCandidate.name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter your name"
                  />
                </div>
                
                <div className="mb-4">
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                    Description *
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    required
                    rows="3"
                    value={newCandidate.description}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Why should people vote for you?"
                  />
                </div>
                
                <div className="flex space-x-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      setNewCandidate({ campaignId: "", position: "", name: "", description: "" });
                    }}
                    className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition duration-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingOnChain}
                    className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition duration-300 disabled:opacity-60"
                  >
                    {creatingOnChain ? "Registering..." : "Register"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CandidatePortal;
