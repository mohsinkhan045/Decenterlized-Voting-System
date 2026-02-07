// Error Handling System for Decentralized Voting
// This file manages all errors and provides user-friendly messages

export class ErrorHandler {
  constructor() {
    this.errorTypes = {
      WALLET_ERROR: 'WALLET_ERROR',
      CONTRACT_ERROR: 'CONTRACT_ERROR',
      NETWORK_ERROR: 'NETWORK_ERROR',
      VALIDATION_ERROR: 'VALIDATION_ERROR',
      AUTHENTICATION_ERROR: 'AUTHENTICATION_ERROR',
      PERMISSION_ERROR: 'PERMISSION_ERROR',
      UNKNOWN_ERROR: 'UNKNOWN_ERROR'
    };
  }

  // Main error handling method
  handleError(error, context = '') {
    console.error(`Error in ${context}:`, error);
    
    const errorInfo = this.analyzeError(error);
    const userMessage = this.getUserFriendlyMessage(errorInfo);
    
    return {
      type: errorInfo.type,
      message: userMessage,
      originalError: error,
      context: context,
      timestamp: new Date().toISOString()
    };
  }

  // Analyze error to determine type
  analyzeError(error) {
    if (!error) {
      return { type: this.errorTypes.UNKNOWN_ERROR, code: 'UNKNOWN' };
    }

    const errorMessage = error.message || error.toString();
    const errorCode = error.code || 'UNKNOWN';

    // Wallet errors
    if (errorCode === 4001 || errorMessage.includes('User rejected')) {
      return { type: this.errorTypes.WALLET_ERROR, code: 'USER_REJECTED' };
    }
    
    if (errorCode === -32602 || errorMessage.includes('Invalid params')) {
      return { type: this.errorTypes.WALLET_ERROR, code: 'INVALID_PARAMS' };
    }

    // Contract errors
    if (errorMessage.includes('Only admin')) {
      return { type: this.errorTypes.PERMISSION_ERROR, code: 'ONLY_ADMIN' };
    }
    
    if (errorMessage.includes('Campaign does not exist')) {
      return { type: this.errorTypes.VALIDATION_ERROR, code: 'CAMPAIGN_NOT_FOUND' };
    }
    
    if (errorMessage.includes('Already registered')) {
      return { type: this.errorTypes.VALIDATION_ERROR, code: 'ALREADY_REGISTERED' };
    }
    
    if (errorMessage.includes('Already voted')) {
      return { type: this.errorTypes.VALIDATION_ERROR, code: 'ALREADY_VOTED' };
    }
    
    if (errorMessage.includes('Voting not active')) {
      return { type: this.errorTypes.VALIDATION_ERROR, code: 'VOTING_NOT_ACTIVE' };
    }
    
    if (errorMessage.includes('Candidate not approved')) {
      return { type: this.errorTypes.VALIDATION_ERROR, code: 'CANDIDATE_NOT_APPROVED' };
    }

    // Network errors
    if (errorMessage.includes('Network Error') || errorMessage.includes('fetch')) {
      return { type: this.errorTypes.NETWORK_ERROR, code: 'NETWORK_ERROR' };
    }

    // Authentication errors
    if (errorMessage.includes('Invalid token') || errorMessage.includes('Unauthorized')) {
      return { type: this.errorTypes.AUTHENTICATION_ERROR, code: 'INVALID_TOKEN' };
    }

    return { type: this.errorTypes.UNKNOWN_ERROR, code: 'UNKNOWN' };
  }

  // Get user-friendly error messages
  getUserFriendlyMessage(errorInfo) {
    const messages = {
      // Wallet errors
      'USER_REJECTED': 'Transaction was cancelled by user. Please try again.',
      'INVALID_PARAMS': 'Invalid transaction parameters. Please check your input.',
      
      // Permission errors
      'ONLY_ADMIN': 'Only admin can perform this action. Please contact administrator.',
      
      // Validation errors
      'CAMPAIGN_NOT_FOUND': 'Campaign not found. Please select a valid campaign.',
      'ALREADY_REGISTERED': 'You are already registered. Please check your status.',
      'ALREADY_VOTED': 'You have already voted in this campaign.',
      'VOTING_NOT_ACTIVE': 'Voting is not active for this campaign. Please wait for admin to start voting.',
      'CANDIDATE_NOT_APPROVED': 'Candidate is not approved yet. Please wait for admin approval.',
      
      // Network errors
      'NETWORK_ERROR': 'Network error occurred. Please check your internet connection and try again.',
      
      // Authentication errors
      'INVALID_TOKEN': 'Authentication failed. Please login again.',
      
      // Unknown errors
      'UNKNOWN': 'An unexpected error occurred. Please try again or contact support.'
    };

    return messages[errorInfo.code] || messages['UNKNOWN'];
  }

  // Show error to user
  showError(errorInfo, showAlert = true) {
    const message = this.getUserFriendlyMessage(errorInfo);
    
    if (showAlert) {
      alert(message);
    }
    
    return message;
  }

  // Log error for debugging
  logError(errorInfo, context = '') {
    console.group(`Error Log - ${context}`);
    console.error('Type:', errorInfo.type);
    console.error('Code:', errorInfo.code);
    console.error('Message:', errorInfo.message);
    console.error('Context:', context);
    console.error('Timestamp:', errorInfo.timestamp);
    console.error('Original Error:', errorInfo.originalError);
    console.groupEnd();
  }

  // Handle specific error types
  handleWalletError(error) {
    return this.handleError(error, 'Wallet Connection');
  }

  handleContractError(error) {
    return this.handleError(error, 'Smart Contract');
  }

  handleNetworkError(error) {
    return this.handleError(error, 'Network');
  }

  handleValidationError(error) {
    return this.handleError(error, 'Validation');
  }

  handleAuthenticationError(error) {
    return this.handleError(error, 'Authentication');
  }

  handlePermissionError(error) {
    return this.handleError(error, 'Permission');
  }
}

// Export singleton instance
export const errorHandler = new ErrorHandler();

// Export error types for use in components
export const ERROR_TYPES = {
  WALLET_ERROR: 'WALLET_ERROR',
  CONTRACT_ERROR: 'CONTRACT_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR: 'AUTHENTICATION_ERROR',
  PERMISSION_ERROR: 'PERMISSION_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
};
