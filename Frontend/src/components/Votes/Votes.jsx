import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import abi from "../../contracts/VotingSystem.json";
import img from "./voterimg.png";
import imgs from "./tokenimg.png";

function Voters() {
  const [state, setState] = useState({
    provider: null,
    signer: null,
    contract: null,
  });
  const [memos, setMemos] = useState([]);
  const [voterAge, setVoterAge] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState("");
  const [validationMessage, setValidationMessage] = useState("");

  const contract = state.contract;

  const connectWallet = async () => {
    const contractAddress = "0x7793183712660eeB5510756AcAfcD6C9f75B4D68";
    const contractABI = abi.abi;

    const provider = new ethers.providers.Web3Provider(window.ethereum);
    const signer = provider.getSigner();
    const contract = new ethers.Contract(contractAddress, contractABI, signer);
    setState({ provider, signer, contract });
  };

  useEffect(() => {
    connectWallet();
  }, []);

  useEffect(() => {
    const memosMessage = async () => {
      const memos = await contract.Candidates();
      setMemos(memos);
    };
    contract && memosMessage();
  }, [contract]);

  const buyVote = async (event) => {
    event.preventDefault();
    alert(contract);
    const amount = { value: 10000 };
    const transaction = await contract.buyTokens(amount);
    await transaction;
    alert("Transaction is done");
  };

  const handleSetVoterAge = async () => {
    if (state.contract && voterAge) {
      try {
        const ages = await state.contract.setVoterAge(voterAge);
        await ages;
        alert("Voter age set successfully to: " + voterAge);
      } catch (error) {
        alert("Error setting voter age: " + error);
      }
    } else {
      alert("Invalid input or contract not loaded.");
    }
  };

  const handleVote = async () => {
    if (!voterAge) {
      setValidationMessage("Please set your age before voting.");
      return;
    }

    if (state.contract && selectedCandidate) {
      try {
        const votes = await state.contract.vote(selectedCandidate);
        await votes;
        alert("Voted successfully for candidate: " + selectedCandidate);
      } catch (error) {
        alert("Error voting: " + error);
      }
    } else {
      alert("Invalid input or contract not loaded.");
    }
  };

  return (
    <>
      <section className="relative py-16 bg-gradient-to-br from-green-50 via-white to-blue-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3">Votes</h1>
            <p className="text-gray-600">Set your age, buy token, select a candidate, and vote securely.</p>
          </div>

          <div className="bg-white rounded-xl shadow-soft p-6 mb-10">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center">
                <img className="w-10 h-10 mr-3" src={imgs} alt="tokenimg" />
                <div>
                  <div className="text-lg font-semibold text-gray-900">EVotingToken</div>
                  <div className="text-xs text-gray-500">Ticker: EVT</div>
                </div>
              </div>
              <button onClick={buyVote} className="bg-red-500 hover:bg-red-600 text-white px-5 py-2 rounded-lg transition">Buy Token</button>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-soft p-6 mb-10">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div className="sm:col-span-1">
                <label htmlFor="age" className="block text-sm font-medium text-gray-700 mb-1">Age</label>
                <input
                  type="number"
                  value={voterAge}
                  onChange={(e) => setVoterAge(e.target.value)}
                  className="w-full bg-gray-50 rounded-md border border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 text-base text-gray-700 py-2 px-3 transition"
                />
              </div>
              <div className="sm:col-span-1">
                <label htmlFor="selectCandidate" className="block text-sm font-medium text-gray-700 mb-1">Select a Candidate</label>
                <select
                  id="selectCandidate"
                  value={selectedCandidate}
                  onChange={(e) => setSelectedCandidate(e.target.value)}
                  className="w-full bg-gray-50 rounded-md border border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 text-base text-gray-700 py-2 px-3 transition"
                >
                  <option value="" disabled>Select candidate description</option>
                  {memos.map((memo) => (
                    <option key={memo.candidateAddress} value={memo.candidateAddress}>{memo.description}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-1 flex gap-3">
                <button onClick={handleSetVoterAge} className="flex-1 bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-lg transition">Submit Age</button>
                <button onClick={handleVote} className="flex-1 bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg transition inline-flex items-center justify-center">
                  <img src={img} alt="vote" className="w-6 h-6 mr-2" /> Vote
                </button>
              </div>
            </div>
            {validationMessage && <p className="mt-3 text-sm text-red-600">{validationMessage}</p>}
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-4">Candidates</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {memos.map((memo) => (
              <div key={Math.random()} className="bg-white rounded-xl shadow-soft p-5 hover:shadow-medium transition">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-lg font-semibold text-gray-900">{memo.name}</div>
                  <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700">Votes: {(() => { try { return memo.voteCount.toString(); } catch { return String(memo.voteCount || 0); } })()}</span>
                </div>
                <p className="text-sm text-gray-600 mb-3 break-words">{memo.description}</p>
                <div className="text-xs text-gray-500 break-words">{memo.candidateAddress}</div>
              </div>
            ))}
            {Array.isArray(memos) && memos.length === 0 && (
              <div className="text-gray-600">No candidates found on-chain.</div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

export default Voters;
