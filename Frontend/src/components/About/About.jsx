import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import abi from "../../contracts/VotingSystem.json";
import img from "./tokenimg.png";
function App() {
  const [owner, setOwner] = useState(
    "0x00000000000000000000000000000000000000"
  );
  const [tokenPrice, setTokenPrice] = useState(0);
  const [minimumVotingAge, setMinimumVotingAge] = useState(0);
  const [tokensRemaining, setTokensRemaining] = useState(0);

  useEffect(() => {
    const connectWallet = async () => {
      const contractAddress = "0x7793183712660eeB5510756AcAfcD6C9f75B4D68";
      const contractABI = abi.abi;

      const provider = new ethers.providers.Web3Provider(ethereum);
      const signer = provider.getSigner();
      const contract = new ethers.Contract(
        contractAddress,
        contractABI,
        signer
      );

      const owner = await contract.owner();
      const tokenPrice = await contract.tokenPrice();
      const TP = String(tokenPrice);
      const minimumVotingAge = await contract.minimumVotingAge();
      const MVA = String(minimumVotingAge);
      const tokensRemaining = await contract.tokens();
      const TR = String(tokensRemaining);

      setOwner(owner);
      setTokenPrice(TP);
      setMinimumVotingAge(MVA);
      setTokensRemaining(TR);
    };
    connectWallet();
  }, []);

  return (
    <>
      <section className="relative py-16 bg-gradient-to-br from-green-50 via-white to-blue-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 animate-fadeInUp">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3">About Voting System</h1>
            <p className="text-gray-600 max-w-2xl mx-auto">
              You can find owner address, token value, minimum age and remaining tokens here.
            </p>
          </div>

          <div className="flex flex-col items-center mb-10 animate-fadeInUp">
            <div className="flex items-center space-x-3 bg-white/90 backdrop-blur rounded-xl shadow-soft px-5 py-3">
              <img className="w-10 h-10" src={img} alt="tokenimg" />
              <div className="text-left">
                <div className="text-lg font-semibold text-gray-900">EVotingToken</div>
                <div className="text-xs text-gray-500">Ticker: EVT</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-xl shadow-soft p-6 hover:shadow-medium transition duration-300 animate-fadeInUp">
              <div className="flex items-center mb-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 text-green-600 flex items-center justify-center mr-3">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 15c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                </div>
                <h2 className="text-sm font-semibold text-gray-500">Owner Address</h2>
              </div>
              <p className="text-sm break-all text-gray-900">{owner}</p>
            </div>

            <div className="bg-white rounded-xl shadow-soft p-6 hover:shadow-medium transition duration-300 animate-fadeInUp delay-200">
              <div className="flex items-center mb-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center mr-3">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1"/></svg>
                </div>
                <h2 className="text-sm font-semibold text-gray-500">Token Price</h2>
              </div>
              <p className="text-2xl font-bold text-gray-900">{tokenPrice} <span className="text-sm font-medium text-gray-500">wei</span></p>
            </div>

            <div className="bg-white rounded-xl shadow-soft p-6 hover:shadow-medium transition duration-300 animate-fadeInUp delay-300">
              <div className="flex items-center mb-3">
                <div className="w-10 h-10 rounded-lg bg-yellow-100 text-yellow-600 flex items-center justify-center mr-3">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-3.866 0-7 2.239-7 5s3.134 5 7 5 7-2.239 7-5-3.134-5-7-5z"/></svg>
                </div>
                <h2 className="text-sm font-semibold text-gray-500">Minimum Voting Age</h2>
              </div>
              <p className="text-2xl font-bold text-gray-900">{minimumVotingAge}</p>
            </div>

            <div className="bg-white rounded-xl shadow-soft p-6 hover:shadow-medium transition duration-300 animate-fadeInUp delay-500">
              <div className="flex items-center mb-3">
                <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center mr-3">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h10m-5-9v14"/></svg>
                </div>
                <h2 className="text-sm font-semibold text-gray-500">Tokens Remaining</h2>
              </div>
              <p className="text-2xl font-bold text-gray-900">{tokensRemaining}</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default App;

