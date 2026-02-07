import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import abi from "../../contracts/VotingSystem.json";
import img from "./candidateimg.png";

function Candidate() {
  const [state, setState] = useState({
    provider: null,
    signer: null,
    contract: null,
  });
  const [candidateName, setCandidateName] = useState("");
  const [candidateDescription, setCandidateDescription] = useState("");
  const [memos, setMemos] = useState([]);

  const contract = state.contract;

  const connectWallet = async () => {
    const contractAddress = "0xa171b6C9C9Bd4d1a6fBDC32A705Ebb5A81E1c552";
    const contractABI = abi.abi;

    const provider = new ethers.providers.Web3Provider(window.ethereum);
    const signer = provider.getSigner();
    const contract = new ethers.Contract(contractAddress, contractABI, signer);
    setState({ provider, signer, contract });
  };

  useEffect(() => {
    connectWallet();
  }, []);

  const buyVote = async (event) => {
    event.preventDefault();
    if (state.contract && candidateName && candidateDescription) {
      try {
        const addcandidate = await state.contract.addCandidate(
          candidateName,
          candidateDescription
        );
        await addcandidate.await();
        alert("Candidate added successfully");
      } catch (error) {
        alert("Error adding candidate: ", error);
      }
    } else {
      alert("Invalid input or contract not loaded.");
    }
  };

  useEffect(() => {
    const memosMessage = async () => {
      const memos = await contract.Candidates();
      setMemos(memos);
    };
    contract && memosMessage();
  }, [contract]);

  return (
    <>
      <section className="relative py-16 bg-gradient-to-br from-green-50 via-white to-blue-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3">Candidates</h1>
            <p className="text-gray-600">Provide your name and description. Message is optional.</p>
          </div>

          <div className="bg-white rounded-xl shadow-soft p-6 mb-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  className="w-full bg-gray-50 rounded-md border border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 text-base text-gray-700 py-2 px-3 transition"
                />
              </div>
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <input
                  type="text"
                  value={candidateDescription}
                  onChange={(e) => setCandidateDescription(e.target.value)}
                  className="w-full bg-gray-50 rounded-md border border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 text-base text-gray-700 py-2 px-3 transition"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">Message (Optional)</label>
                <textarea
                  id="message"
                  name="message"
                  className="w-full bg-gray-50 rounded-md border border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 h-28 text-base text-gray-700 py-2 px-3 transition resize-none"
                ></textarea>
              </div>
            </div>
            <div className="mt-6">
              <button
                onClick={buyVote}
                className="group inline-flex items-center justify-center w-full sm:w-auto bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-3 rounded-lg shadow-medium hover:shadow-strong transform hover:-translate-y-0.5 transition"
              >
                <img src={img} alt="vote" className="w-8 h-8 mr-2" />
                <span>Register Candidate</span>
                <svg className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
              </button>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-4">Registered Candidates</h2>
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
              <div className="text-gray-600">No candidates yet.</div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

export default Candidate;
