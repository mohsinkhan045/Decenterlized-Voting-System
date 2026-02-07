const pool = require('../config/database');

class Campaign {
  /**
   * Create campaigns table if not exists
   */
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS campaigns (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        description TEXT,
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS campaign_positions (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE,
        position_name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(campaign_id, position_name)
      );
    `;
    try {
      await pool.query(query);
      console.log('Campaigns and campaign_positions tables created successfully');
    } catch (error) {
      console.error('Error creating campaigns tables:', error);
      throw error;
    }
  }

  /**
   * Create a new campaign
   */
  static async create(campaignData) {
    const { name, description, createdBy } = campaignData;
    const query = `
      INSERT INTO campaigns (name, description, created_by)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    try {
      const result = await pool.query(query, [name, description || null, createdBy || null]);
      return result.rows[0];
    } catch (error) {
      console.error('Error creating campaign:', error);
      throw error;
    }
  }

  /**
   * Get all campaigns
   */
  static async getAll() {
    const query = `
      SELECT c.*, 
             COUNT(DISTINCT cp.id) as position_count,
             u.name as created_by_name
      FROM campaigns c
      LEFT JOIN campaign_positions cp ON c.id = cp.campaign_id
      LEFT JOIN users u ON c.created_by = u.id
      GROUP BY c.id, u.name
      ORDER BY c.created_at DESC
    `;
    try {
      const result = await pool.query(query);
      return result.rows;
    } catch (error) {
      console.error('Error fetching campaigns:', error);
      throw error;
    }
  }

  /**
   * Get campaign by ID
   */
  static async findById(id) {
    const query = `
      SELECT c.*, 
             COUNT(DISTINCT cp.id) as position_count,
             u.name as created_by_name
      FROM campaigns c
      LEFT JOIN campaign_positions cp ON c.id = cp.campaign_id
      LEFT JOIN users u ON c.created_by = u.id
      WHERE c.id = $1
      GROUP BY c.id, u.name
    `;
    try {
      const result = await pool.query(query, [id]);
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error finding campaign:', error);
      throw error;
    }
  }

  /**
   * Get campaign by name
   */
  static async findByName(name) {
    try {
      const result = await pool.query('SELECT * FROM campaigns WHERE name = $1', [name]);
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error finding campaign by name:', error);
      throw error;
    }
  }

  /**
   * Update campaign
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
      UPDATE campaigns
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;
    try {
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Error updating campaign:', error);
      throw error;
    }
  }

  /**
   * Delete campaign
   */
  static async delete(id) {
    try {
      const result = await pool.query('DELETE FROM campaigns WHERE id = $1 RETURNING id', [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Error deleting campaign:', error);
      throw error;
    }
  }

  /**
   * Add position to campaign
   */
  static async addPosition(campaignId, positionName) {
    const query = `
      INSERT INTO campaign_positions (campaign_id, position_name)
      VALUES ($1, $2)
      ON CONFLICT (campaign_id, position_name) DO NOTHING
      RETURNING *
    `;
    try {
      const result = await pool.query(query, [campaignId, positionName]);
      return result.rows[0];
    } catch (error) {
      console.error('Error adding position to campaign:', error);
      throw error;
    }
  }

  /**
   * Get positions for a campaign
   */
  static async getPositions(campaignId) {
    const query = `
      SELECT position_name, created_at
      FROM campaign_positions
      WHERE campaign_id = $1
      ORDER BY created_at ASC
    `;
    try {
      const result = await pool.query(query, [campaignId]);
      return result.rows.map(row => row.position_name);
    } catch (error) {
      console.error('Error fetching campaign positions:', error);
      throw error;
    }
  }

  /**
   * Remove position from campaign
   */
  static async removePosition(campaignId, positionName) {
    try {
      const result = await pool.query(
        'DELETE FROM campaign_positions WHERE campaign_id = $1 AND position_name = $2 RETURNING *',
        [campaignId, positionName]
      );
      return result.rows[0];
    } catch (error) {
      console.error('Error removing position from campaign:', error);
      throw error;
    }
  }

  /**   * Get campaign with positions
   */
  static async getCampaignWithPositions(campaignId) {
    const campaign = await this.findById(campaignId);
    if (!campaign) return null;
    
    const positions = await this.getPositions(campaignId);
    return {
      ...campaign,
      positions
    };
  }
}

module.exports = Campaign;

