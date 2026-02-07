// scripts/initDatabase.js
const User = require('../models/User');
const Campaign = require('../models/Campaign');
const bcrypt = require('bcryptjs');

async function initializeDatabase() {
  try {
    console.log('Initializing database with sample data...');

    // Create users table if not exists
    await User.createTable();
    
    // Create campaigns table if not exists
    await Campaign.createTable();

    // ---------- ADMIN CREATION ----------
    const existingAdmin = await User.findByEmail('javeriaasim214@gmail.com');
    if (!existingAdmin) {
      const adminData = {
        name: 'System Administrator',
        email: 'javeriaasim214@gmail.com',
        password: 'Javeria123',
        userType: 'admin',
        cnic: '12345-1234567-1',
        phone: '+92-300-1234567'
      };
      await User.create(adminData);
      console.log('Default admin user created: javeriaasim214@gmail.com / Javeria123');
    } else {
      console.log('Admin user already exists.');
    }

    // ---------- CANDIDATES CREATION ----------
    const candidates = [
      {
        name: 'Candidate One',
        email: 'candidate1@example.com',
        password: 'candidate123',
        userType: 'candidate',
        cnic: '12345-1234567-2',
        phone: '+92-300-1234568'
      },
      {
        name: 'Candidate Two',
        email: 'candidate2@example.com',
        password: 'candidate123',
        userType: 'candidate',
        cnic: '12345-1234567-3',
        phone: '+92-300-1234569'
      },
      {
        name: 'Candidate Three',
        email: 'candidate3@example.com',
        password: 'candidate123',
        userType: 'candidate',
        cnic: '12345-1234567-4',
        phone: '+92-300-1234570'
      }
    ];

    for (const candidate of candidates) {
      const existingCandidate = await User.findByEmail(candidate.email);
      if (!existingCandidate) {
        await User.create(candidate);
        console.log(`Candidate created: ${candidate.email} / ${candidate.password}`);
      } else {
        console.log(`Candidate already exists: ${candidate.email}`);
      }
    }

    // ---------- VOTERS CREATION ----------
    const voters = [
      {
        name: 'Voter One',
        email: 'voter1@example.com',
        password: 'voter123',
        userType: 'voter',
        cnic: '12345-1234567-5',
        phone: '+92-300-1234571'
      },
      {
        name: 'Voter Two',
        email: 'voter2@example.com',
        password: 'voter123',
        userType: 'voter',
        cnic: '12345-1234567-6',
        phone: '+92-300-1234572'
      },
      {
        name: 'Voter Three',
        email: 'voter3@example.com',
        password: 'voter123',
        userType: 'voter',
        cnic: '12345-1234567-7',
        phone: '+92-300-1234573'
      },
      {
        name: 'Voter Four',
        email: 'voter4@example.com',
        password: 'voter123',
        userType: 'voter',
        cnic: '12345-1234567-8',
        phone: '+92-300-1234574'
      },
      {
        name: 'Voter Five',
        email: 'voter5@example.com',
        password: 'voter123',
        userType: 'voter',
        cnic: '12345-1234567-9',
        phone: '+92-300-1234575'
      }
    ];

    for (const voter of voters) {
      const existingVoter = await User.findByEmail(voter.email);
      if (!existingVoter) {
        await User.create(voter);
        console.log(`Voter created: ${voter.email} / ${voter.password}`);
      } else {
        console.log(`Voter already exists: ${voter.email}`);
      }
    }

    console.log('\n Database initialization completed successfully!\n');

    // ---------- USER STATISTICS ----------
    if (typeof User.getUserCountByType === 'function') {
      const userStats = await User.getUserCountByType();
      console.log('User Statistics:');
      userStats.forEach(stat => {
        console.log(`   ${stat.user_type}: ${stat.count} users`);
      });
    } else {
      console.log('Skipping user statistics — getUserCountByType() not defined in model.');
    }

  } catch (error) {
    console.error('Error initializing database:', error.message);
    process.exit(1);
  }
}

// Run initialization if executed directly
if (require.main === module) {
  initializeDatabase()
    .then(() => {
      console.log('Database setup complete!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Database setup failed:', error);
      process.exit(1);
    });
}

module.exports = initializeDatabase;
