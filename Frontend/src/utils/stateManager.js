// State Management System for Decentralized Voting
// This file manages global application state

import { errorHandler } from './errorHandler';

export class StateManager {
  constructor() {
    this.state = {
      // User state
      user: {
        address: null,
        role: null,
        isConnected: false,
        isAuthenticated: false
      },
      
      // Campaign state
      campaigns: [],
      selectedCampaign: null,
      campaignStats: {},
      
      // Voting state
      candidates: [],
      voters: [],
      votingStatus: {
        hasVoted: false,
        votedCandidate: null
      },
      
      // UI state
      loading: false,
      error: null,
      success: null
    };
    
    this.listeners = [];
  }

  // Subscribe to state changes
  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // Notify all listeners of state change
  notify() {
    this.listeners.forEach(listener => listener(this.state));
  }

  // Update state and notify listeners
  setState(newState) {
    this.state = { ...this.state, ...newState };
    this.notify();
  }

  // Get current state
  getState() {
    return this.state;
  }

  // User state methods
  setUser(userData) {
    this.setState({
      user: { ...this.state.user, ...userData }
    });
  }

  setUserAddress(address) {
    this.setState({
      user: { ...this.state.user, address, isConnected: !!address }
    });
  }

  setUserRole(role) {
    this.setState({
      user: { ...this.state.user, role }
    });
  }

  setAuthenticationStatus(isAuthenticated) {
    this.setState({
      user: { ...this.state.user, isAuthenticated }
    });
  }

  // Campaign state methods
  setCampaigns(campaigns) {
    this.setState({ campaigns });
  }

  setSelectedCampaign(campaign) {
    this.setState({ selectedCampaign: campaign });
  }

  setCampaignStats(stats) {
    this.setState({ campaignStats: stats });
  }

  // Voting state methods
  setCandidates(candidates) {
    this.setState({ candidates });
  }

  setVoters(voters) {
    this.setState({ voters });
  }

  setVotingStatus(status) {
    this.setState({
      votingStatus: { ...this.state.votingStatus, ...status }
    });
  }

  // UI state methods
  setLoading(loading) {
    this.setState({ loading });
  }

  setError(error) {
    this.setState({ error });
  }

  setSuccess(success) {
    this.setState({ success });
  }

  clearMessages() {
    this.setState({ error: null, success: null });
  }

  // Reset state
  reset() {
    this.setState({
      user: {
        address: null,
        role: null,
        isConnected: false,
        isAuthenticated: false
      },
      campaigns: [],
      selectedCampaign: null,
      campaignStats: {},
      candidates: [],
      voters: [],
      votingStatus: {
        hasVoted: false,
        votedCandidate: null
      },
      loading: false,
      error: null,
      success: null
    });
  }

  // Async state updates with error handling
  async updateStateAsync(updateFunction) {
    try {
      this.setLoading(true);
      this.clearMessages();
      
      const result = await updateFunction();
      
      this.setLoading(false);
      return { success: true, data: result };
    } catch (error) {
      this.setLoading(false);
      const errorInfo = errorHandler.handleError(error, 'State Update');
      this.setError(errorInfo.message);
      return { success: false, error: errorInfo };
    }
  }

  // Campaign operations
  async loadCampaigns() {
    return await this.updateStateAsync(async () => {
      // Implementation for loading campaigns
      // This would call the smart contract
      const campaigns = []; // Placeholder
      this.setCampaigns(campaigns);
      return campaigns;
    });
  }

  async loadCampaignData(campaignId) {
    return await this.updateStateAsync(async () => {
      // Implementation for loading campaign data
      // This would call the smart contract
      const campaignData = {}; // Placeholder
      this.setSelectedCampaign(campaignData);
      return campaignData;
    });
  }

  async loadCandidates(campaignId) {
    return await this.updateStateAsync(async () => {
      // Implementation for loading candidates
      // This would call the smart contract
      const candidates = []; // Placeholder
      this.setCandidates(candidates);
      return candidates;
    });
  }

  async loadVoters(campaignId) {
    return await this.updateStateAsync(async () => {
      // Implementation for loading voters
      // This would call the smart contract
      const voters = []; // Placeholder
      this.setVoters(voters);
      return voters;
    });
  }

  // Voting operations
  async vote(campaignId, candidateAddress) {
    return await this.updateStateAsync(async () => {
      // Implementation for voting
      // This would call the smart contract
      this.setVotingStatus({ hasVoted: true, votedCandidate: candidateAddress });
      return { success: true };
    });
  }

  async checkVotingStatus(campaignId, userAddress) {
    return await this.updateStateAsync(async () => {
      // Implementation for checking voting status
      // This would call the smart contract
      const status = { hasVoted: false, votedCandidate: null }; // Placeholder
      this.setVotingStatus(status);
      return status;
    });
  }
}

// Export singleton instance
export const stateManager = new StateManager();

// Export state selectors
export const selectors = {
  getUser: (state) => state.user,
  getCampaigns: (state) => state.campaigns,
  getSelectedCampaign: (state) => state.selectedCampaign,
  getCandidates: (state) => state.candidates,
  getVoters: (state) => state.voters,
  getVotingStatus: (state) => state.votingStatus,
  getLoading: (state) => state.loading,
  getError: (state) => state.error,
  getSuccess: (state) => state.success
};
