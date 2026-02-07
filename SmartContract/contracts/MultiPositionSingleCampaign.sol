// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

contract MultiPositionSingleCampaign {
    address public owner;

    enum Role { None, Voter, Candidate }

    struct Candidate {
        address candidateAddress;
        string name;
        string description;
        uint voteCount;
        bool approved;
    }

    struct Voter {
        bool registered;
        bool hasVoted;
        address votedCandidate;
    }

    struct Position {
        string name;
        uint campaignId;  // Link position to campaign
        mapping(address => Candidate) candidates;
        address[] candidateList;
        mapping(address => Voter) voters;
        address[] voterList;
        bool active;
        bool ended;
        address winner;
    }

    struct Campaign {
        string name;
        string description;
        uint[] positionIds;  // List of position IDs in this campaign
        bool exists;
    }

    // Campaigns mapping: campaignId => Campaign
    mapping(uint => Campaign) public campaigns;
    uint[] public campaignList;
    uint public campaignCounter;

    // Positions mapping: positionId => Position
    mapping(uint => Position) private positions;
    uint[] private positionList;
    uint public positionCounter;

    // Mapping: campaignId => positionIds[]
    mapping(uint => uint[]) public campaignPositions;

    // Global user roles and candidate-position membership
    mapping(address => Role) public userRoles;
    mapping(address => mapping(uint => bool)) public candidateInPosition;  // positionId based

    // Events
    event CampaignCreated(uint campaignId, string campaignName);
    event PositionAdded(uint campaignId, uint positionId, string positionName);
    event CandidateRegistered(uint positionId, address candidate, string name);
    event CandidateApproved(uint positionId, address candidate);
    event VoterRegistered(uint positionId, address voter);
    event Voted(uint positionId, address voter, address candidate);
    event PositionStarted(uint positionId);
    event PositionEnded(uint positionId);
    event WinnerDeclared(uint positionId, address winner, string name, uint votes);
    event SampleCandidatesAdded(uint positionId, uint count);
    event SampleVotersAdded(uint positionId, uint count);
    event CandidateRemoved(uint positionId, address candidate);
    event VoterRemoved(uint positionId, address voter);
    event OwnershipTransferred(address previousOwner, address newOwner);

    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only admin");
        _;
    }

    modifier notOwner() {
        require(msg.sender != owner, "Owner cannot perform this action");
        _;
    }

    modifier campaignExists(uint _campaignId) {
        require(campaigns[_campaignId].exists, "Campaign does not exist");
        _;
    }

    modifier positionExists(uint _positionId) {
        require(_positionId > 0 && _positionId < positionCounter, "Position does not exist");
        // Check if position actually exists in positionList
        bool found = false;
        for (uint i = 0; i < positionList.length; i++) {
            if (positionList[i] == _positionId) {
                found = true;
                break;
            }
        }
        require(found, "Position does not exist");
        _;
    }

    constructor() {
        owner = msg.sender;
        campaignCounter = 1;  // Start from 1
        positionCounter = 1;   // Start from 1
    }

    // ==================== CAMPAIGN FUNCTIONS ====================

    function createCampaign(string calldata _name, string calldata _description) external onlyOwner returns (uint) {
        uint campaignId = campaignCounter++;
        campaigns[campaignId] = Campaign({
            name: _name,
            description: _description,
            positionIds: new uint[](0),
            exists: true
        });
        campaignList.push(campaignId);
        emit CampaignCreated(campaignId, _name);
        return campaignId;
    }

    function getCampaignCount() external view returns (uint) {
        return campaignList.length;
    }

    function getCampaignIds() external view returns (uint[] memory) {
        return campaignList;
    }

    function getCampaign(uint _campaignId) external view campaignExists(_campaignId) returns (
        string memory name,
        string memory description,
        uint[] memory positionIds
    ) {
        Campaign storage c = campaigns[_campaignId];
        return (c.name, c.description, c.positionIds);
    }

    // ==================== POSITION FUNCTIONS ====================

    function addPosition(uint _campaignId, string calldata _name) external onlyOwner campaignExists(_campaignId) returns (uint) {
        uint positionId = positionCounter++;
        Position storage p = positions[positionId];
        p.name = _name;
        p.campaignId = _campaignId;
        
        positionList.push(positionId);
        campaigns[_campaignId].positionIds.push(positionId);
        campaignPositions[_campaignId].push(positionId);
        
        emit PositionAdded(_campaignId, positionId, _name);
        return positionId;
    }

    function getPositionIds() external view returns (uint[] memory) {
        return positionList;
    }

    function getPositionCount() external view returns (uint) {
        return positionList.length;
    }

    function getPosition(uint _positionId) external view positionExists(_positionId) returns (
        string memory name,
        uint campaignId,
        bool active,
        bool ended,
        address winner
    ) {
        Position storage p = positions[_positionId];
        return (p.name, p.campaignId, p.active, p.ended, p.winner);
    }

    function getPositionsByCampaign(uint _campaignId) external view campaignExists(_campaignId) returns (uint[] memory) {
        return campaigns[_campaignId].positionIds;
    }


    function registerAsVoter(uint _positionId) external notOwner positionExists(_positionId) {
        Position storage p = positions[_positionId];
        require(!p.voters[msg.sender].registered, "Already registered as voter for this position");

        p.voters[msg.sender] = Voter(true, false, address(0));
        p.voterList.push(msg.sender);

        if (userRoles[msg.sender] == Role.None) {
            userRoles[msg.sender] = Role.Voter;
        }

        emit VoterRegistered(_positionId, msg.sender);
    }

    function registerAsCandidate(
        uint _positionId,
        string calldata _name,
        string calldata _description
    ) external notOwner positionExists(_positionId) {
        Position storage p = positions[_positionId];
        require(!candidateInPosition[msg.sender][_positionId], "Already candidate in this position");

        Candidate memory cand = Candidate(msg.sender, _name, _description, 0, false);
        p.candidates[msg.sender] = cand;
        p.candidateList.push(msg.sender);

        userRoles[msg.sender] = Role.Candidate;
        candidateInPosition[msg.sender][_positionId] = true;

        emit CandidateRegistered(_positionId, msg.sender, _name);
    }

    // Approve candidate (admin)
    function approveCandidate(uint _positionId, address _candidate) external onlyOwner positionExists(_positionId) {
        Position storage p = positions[_positionId];
        require(p.candidates[_candidate].candidateAddress != address(0), "Candidate not found");
        p.candidates[_candidate].approved = true;
        emit CandidateApproved(_positionId, _candidate);
    }


    function startPositionVoting(uint _positionId) external onlyOwner positionExists(_positionId) {
        Position storage p = positions[_positionId];
        require(!p.active, "Already started");
        p.active = true;
        emit PositionStarted(_positionId);
    }

    function endPositionVoting(uint _positionId) external onlyOwner positionExists(_positionId) {
        Position storage p = positions[_positionId];
        require(p.active, "Position not active");
        p.active = false;
        p.ended = true;
        emit PositionEnded(_positionId);
    }

    function vote(uint _positionId, address _candidate) external notOwner positionExists(_positionId) {
        Position storage p = positions[_positionId];
        require(p.active, "Voting not active for this position");
        require(p.voters[msg.sender].registered, "Not registered as voter for this position");
        require(!p.voters[msg.sender].hasVoted, "Already voted for this position");
        require(p.candidates[_candidate].candidateAddress != address(0), "Invalid candidate");
        require(p.candidates[_candidate].approved, "Candidate not approved");

        p.candidates[_candidate].voteCount += 1;
        p.voters[msg.sender].hasVoted = true;
        p.voters[msg.sender].votedCandidate = _candidate;

        emit Voted(_positionId, msg.sender, _candidate);
    }

    // Compute winner for a position and cache it (admin-callable or public)
    function computeWinnerForPosition(uint _positionId) public positionExists(_positionId) returns (
        address winnerAddress,
        string memory winnerName,
        uint winnerVotes
    ) {
        Position storage p = positions[_positionId];
        require(p.ended, "Position voting not ended yet");

        uint highestVotes = 0;
        address winnerAddr = address(0);
        string memory name = "";

        for (uint i = 0; i < p.candidateList.length; i++) {
            address candAddr = p.candidateList[i];
            Candidate storage cand = p.candidates[candAddr];
            if (cand.voteCount > highestVotes) {
                highestVotes = cand.voteCount;
                winnerAddr = candAddr;
                name = cand.name;
            }
        }

        p.winner = winnerAddr;
        emit WinnerDeclared(_positionId, winnerAddr, name, highestVotes);

        return (winnerAddr, name, highestVotes);
    }

    // View-only winner computation (does not modify state)
    function getWinnerView(uint _positionId) external view positionExists(_positionId) returns (
        address winnerAddress,
        string memory winnerName,
        uint winnerVotes
    ) {
        Position storage p = positions[_positionId];
        require(p.ended, "Position voting not ended yet");

        uint highestVotes = 0;
        address winnerAddr = address(0);
        string memory name = "";

        for (uint i = 0; i < p.candidateList.length; i++) {
            address candAddr = p.candidateList[i];
            Candidate storage cand = p.candidates[candAddr];
            if (cand.voteCount > highestVotes) {
                highestVotes = cand.voteCount;
                winnerAddr = candAddr;
                name = cand.name;
            }
        }

        return (winnerAddr, name, highestVotes);
    }

    // Result report covering all positions (aligned arrays)
    function getResultReport() external view returns (
        uint[] memory positionIds,
        address[] memory winners,
        string[] memory winnerNames,
        uint[] memory winnerVotes,
        uint[] memory totalCandidatesPerPosition,
        uint[] memory totalVotersPerPosition
    ) {
        uint posCount = positionList.length;
        positionIds = new uint[](posCount);
        winners = new address[](posCount);
        winnerNames = new string[](posCount);
        winnerVotes = new uint[](posCount);
        totalCandidatesPerPosition = new uint[](posCount);
        totalVotersPerPosition = new uint[](posCount);

        for (uint i = 0; i < posCount; i++) {
            uint posId = positionList[i];
            positionIds[i] = posId;

            Position storage p = positions[posId];
            totalCandidatesPerPosition[i] = p.candidateList.length;
            totalVotersPerPosition[i] = p.voterList.length;

            // compute winner (view)
            uint highestVotes = 0;
            address winnerAddr = address(0);
            string memory name = "";
            for (uint j = 0; j < p.candidateList.length; j++) {
                address candAddr = p.candidateList[j];
                Candidate storage cand = p.candidates[candAddr];
                if (cand.voteCount > highestVotes) {
                    highestVotes = cand.voteCount;
                    winnerAddr = candAddr;
                    name = cand.name;
                }
            }
            winners[i] = winnerAddr;
            winnerNames[i] = name;
            winnerVotes[i] = highestVotes;
        }
    }

    function getCandidates(uint _positionId) external view positionExists(_positionId) returns (Candidate[] memory) {
        Position storage p = positions[_positionId];
        Candidate[] memory out = new Candidate[](p.candidateList.length);
        for (uint i = 0; i < p.candidateList.length; i++) {
            out[i] = p.candidates[p.candidateList[i]];
        }
        return out;
    }

    function getVoters(uint _positionId) external view positionExists(_positionId) returns (address[] memory) {
        Position storage p = positions[_positionId];
        return p.voterList;
    }

    function hasVoted(uint _positionId, address _voter) external view positionExists(_positionId) returns (bool) {
        Position storage p = positions[_positionId];
        return p.voters[_voter].hasVoted;
    }

    function getPositionStatus(uint _positionId) external view positionExists(_positionId) returns (bool active, bool ended) {
        Position storage p = positions[_positionId];
        return (p.active, p.ended);
    }


    function addSampleCandidates(
        uint _positionId,
        address[] calldata _cAddrs,
        string[] calldata _names,
        string[] calldata _descs
    ) external onlyOwner positionExists(_positionId) {
        require(_cAddrs.length == _names.length && _names.length == _descs.length, "Array lengths mismatch");
        Position storage p = positions[_positionId];
        for (uint i = 0; i < _cAddrs.length; i++) {
            address a = _cAddrs[i];
            if (candidateInPosition[a][_positionId]) {
                continue;
            }
            Candidate memory cand = Candidate(a, _names[i], _descs[i], 0, true); // approved by default for sample
            p.candidates[a] = cand;
            p.candidateList.push(a);
            userRoles[a] = Role.Candidate;
            candidateInPosition[a][_positionId] = true;
        }
        emit SampleCandidatesAdded(_positionId, _cAddrs.length);
    }

    function addSampleVoters(uint _positionId, address[] calldata _vAddrs) external onlyOwner positionExists(_positionId) {
        Position storage p = positions[_positionId];
        for (uint i = 0; i < _vAddrs.length; i++) {
            address a = _vAddrs[i];
            if (p.voters[a].registered) continue;
            p.voters[a] = Voter(true, false, address(0));
            p.voterList.push(a);
            if (userRoles[a] == Role.None) {
                userRoles[a] = Role.Voter;
            }
        }
        emit SampleVotersAdded(_positionId, _vAddrs.length);
    }


    function removeCandidate(uint _positionId, address _candidate) external onlyOwner positionExists(_positionId) {
        Position storage p = positions[_positionId];
        require(p.candidates[_candidate].candidateAddress != address(0), "Candidate not found");

        // remove from candidateList
        for (uint i = 0; i < p.candidateList.length; i++) {
            if (p.candidateList[i] == _candidate) {
                p.candidateList[i] = p.candidateList[p.candidateList.length - 1];
                p.candidateList.pop();
                break;
            }
        }

        // reset candidateInPosition and possibly global role
        candidateInPosition[_candidate][_positionId] = false;
        bool stillCandidate = false;
        for (uint i = 0; i < positionList.length; i++) {
            if (candidateInPosition[_candidate][positionList[i]]) {
                stillCandidate = true;
                break;
            }
        }
        if (!stillCandidate && userRoles[_candidate] == Role.Candidate) {
            userRoles[_candidate] = Role.None;
        }

        delete p.candidates[_candidate];
        emit CandidateRemoved(_positionId, _candidate);
    }

    function removeVoter(uint _positionId, address _voter) external onlyOwner positionExists(_positionId) {
        Position storage p = positions[_positionId];
        require(p.voters[_voter].registered, "Voter not found");

        for (uint i = 0; i < p.voterList.length; i++) {
            if (p.voterList[i] == _voter) {
                p.voterList[i] = p.voterList[p.voterList.length - 1];
                p.voterList.pop();
                break;
            }
        }

        delete p.voters[_voter];
        emit VoterRemoved(_positionId, _voter);

        // Note: we do not change userRoles here because user might be voter in other positions.
    }


    function approveCandidatesBulk(uint _positionId, address[] calldata _cAddrs) external onlyOwner positionExists(_positionId) {
        Position storage p = positions[_positionId];
        for (uint i = 0; i < _cAddrs.length; i++) {
            address a = _cAddrs[i];
            if (p.candidates[a].candidateAddress != address(0)) {
                p.candidates[a].approved = true;
                emit CandidateApproved(_positionId, a);
            }
        }
    }

    function transferOwnership(address _newOwner) external onlyOwner {
        require(_newOwner != address(0), "Zero address");
        emit OwnershipTransferred(owner, _newOwner);
        owner = _newOwner;
    }
}
