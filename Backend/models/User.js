const pool = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  /**
   * Create users table if not exists
   */
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        user_type VARCHAR(50) NOT NULL CHECK (user_type IN ('admin', 'candidate', 'voter')),
        cnic VARCHAR(20) UNIQUE NOT NULL,
        phone VARCHAR(20) NOT NULL,
        position VARCHAR(255),
        campaign_name VARCHAR(255),
        otp VARCHAR(10),
        otp_expires_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    try {
      await pool.query(query);
      console.log('Users table created successfully');
    } catch (error) {
      console.error('Error creating users table:', error);
      throw error;
    }
  }

  /**
   * Create a new user
   */
  static async create(userData) {
    const { name, email, password, userType, cnic, phone, position, campaignName } = userData;
    const hashedPassword = await bcrypt.hash(password, 10);

    const query = `
      INSERT INTO users (name, email, password, user_type, cnic, phone, position, campaign_name)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, name, email, user_type, cnic, phone, position, campaign_name, created_at
    `;

    try {
      const result = await pool.query(query, [
        name,
        email.toLowerCase(),
        hashedPassword,
        userType,
        cnic,
        phone,
        position || null,
        campaignName || null,
      ]);
      return result.rows[0];
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  /**
   * Find user by email
   */
  static async findByEmail(email) {
    try {
      const result = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error finding user by email:', error);
      throw error;
    }
  }

  /**
   * Find user by ID
   */
  static async findById(id) {
    try {
      const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error finding user by ID:', error);
      throw error;
    }
  }

  /**
   * Find user by CNIC
   */
  static async findByCNIC(cnic) {
    try {
      const result = await pool.query('SELECT * FROM users WHERE cnic = $1', [cnic]);
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error finding user by CNIC:', error);
      throw error;
    }
  }

  /**
   * Get all users
   */
  static async getAllUsers() {
    const query = `
      SELECT id, name, email, user_type, cnic, phone, position, campaign_name, created_at
      FROM users
      ORDER BY created_at DESC
    `;
    try {
      const result = await pool.query(query);
      return result.rows;
    } catch (error) {
      console.error('Error fetching all users:', error);
      throw error;
    }
  }

  /**
   * Get users by type
   */
  static async findByUserType(userType) {
    try {
      const query = `
        SELECT id, name, email, user_type, cnic, phone, position, campaign_name, created_at
        FROM users
        WHERE user_type = $1
        ORDER BY created_at DESC
      `;
      const result = await pool.query(query, [userType]);
      return result.rows;
    } catch (error) {
      console.error('Error finding users by type:', error);
      throw error;
    }
  }

  /**
   * Update user data
   */
  static async update(id, updateData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updateData)) {
      if (value !== undefined) {
        fields.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (fields.length === 0) throw new Error('No fields to update');
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const query = `
      UPDATE users
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  /**
   * Delete user
   */
  static async delete(id) {
    try {
      const result = await pool.query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    }
  }

  /**
   * Verify password
   */
  static async verifyPassword(plainPassword, hashedPassword) {
    try {
      return await bcrypt.compare(plainPassword, hashedPassword);
    } catch (error) {
      console.error('Error verifying password:', error);
      throw error;
    }
  }

  /**
   * Save OTP for login or password reset
   */
  static async saveOTP(email, otp, expiresAt) {
    try {
      const result = await pool.query(
        `UPDATE users SET otp = $1, otp_expires_at = $2 WHERE email = $3 RETURNING id, email, otp_expires_at`,
        [otp, expiresAt, email.toLowerCase()]
      );
      return result.rows[0];
    } catch (error) {
      console.error('Error saving OTP:', error);
      throw error;
    }
  }

  /**
   * Verify OTP
   */
  static async verifyOTP(email, otp) {
    try {
      const query = `
        SELECT * FROM users
        WHERE email = $1 AND otp = $2 AND otp_expires_at > NOW()
      `;
      const result = await pool.query(query, [email.toLowerCase(), otp]);
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error verifying OTP:', error);
      throw error;
    }
  }

  /**
   * Reset password (forgot password flow)
   */
  static async updatePassword(email, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    try {
      const result = await pool.query(
        `UPDATE users SET password = $1, otp = NULL, otp_expires_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE email = $2 RETURNING id, email`,
        [hashedPassword, email.toLowerCase()]
      );
      return result.rows[0];
    } catch (error) {
      console.error('Error updating password:', error);
      throw error;
    }
  }

  /**
   * Get user statistics by type
   */
  static async getUserCountByType() {
    try {
      const result = await pool.query(`
        SELECT user_type, COUNT(*) AS count
        FROM users
        GROUP BY user_type
      `);
      return result.rows;
    } catch (error) {
      console.error('Error fetching user statistics:', error);
      throw error;
    }
  }

  /**
   * Delete expired OTPs (optional maintenance)
   */
  static async cleanExpiredOTPs() {
    try {
      await pool.query(`UPDATE users SET otp = NULL WHERE otp_expires_at < NOW()`);
    } catch (error) {
      console.error('Error cleaning expired OTPs:', error);
    }
  }
}

module.exports = User;
