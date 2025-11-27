import { MongoClient, Collection, Db, Document } from 'mongodb';

export interface ProductReviewStats {
  id: string;
  sku: number;
  storeId?: string;
  updatedAt: number;
  averageOverallRating: number;
  totalReviewCount: number;
  overallRatingRange: number;
  recommendedCount: number;
  notRecommendedCount: number;
  helpfulVoteCount: number;
  notHelpfulVoteCount: number;
  ratingsOnlyReviewCount: number;
  firstSubmissionTime: string;
  lastSubmissionTime: string;
  featuredReviewCount: number;
  ratingDistribution: Array<{
    ratingValue: number;
    count: number;
  }>;
}

export interface ProductData {
  id: string;
  sku: number;
  storeId: string;
  price: number;
  stockTotal: number;
  averageOverallRating: number;
  totalReviewCount: number;
  lastUpdated: string;
  // Add other relevant fields from AllStar
}

export class MongoDbService {
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private isConnected = false;

  constructor(
    private connectionString: string,
    private databaseName: string,
    private environment: 'LAB' | 'PROD'
  ) {}

  /**
   * Connect to MongoDB
   */
  async connect(): Promise<void> {
    try {
      if (this.isConnected && this.client) {
        console.log(`✅ [${this.environment}] Already connected to MongoDB`);
        return;
      }

      console.log(`🔗 [${this.environment}] Connecting to MongoDB...`);
      this.client = new MongoClient(this.connectionString, {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 10000,
      });

      await this.client.connect();
      this.db = this.client.db(this.databaseName);
      this.isConnected = true;
      
      console.log(`✅ [${this.environment}] Connected to MongoDB database: ${this.databaseName}`);
    } catch (error) {
      console.error(`❌ [${this.environment}] Failed to connect to MongoDB:`, error);
      throw error;
    }
  }

  /**
   * Disconnect from MongoDB
   */
  async disconnect(): Promise<void> {
    try {
      if (this.client) {
        await this.client.close();
        this.client = null;
        this.db = null;
        this.isConnected = false;
        console.log(`🔌 [${this.environment}] Disconnected from MongoDB`);
      }
    } catch (error) {
      console.error(`❌ [${this.environment}] Error disconnecting from MongoDB:`, error);
    }
  }

  /**
   * Get product review statistics
   */
  async getProductReviewStats(
    collectionName: string = 'product_review_stats',
    skuList?: number[],
    limit?: number
  ): Promise<ProductReviewStats[]> {
    await this.ensureConnection();
    
    try {
      const collection: Collection<ProductReviewStats> = this.db!.collection(collectionName);
      
      // Build query filter
      const filter: any = {};
      if (skuList && skuList.length > 0) {
        filter.sku = { $in: skuList };
      }

      console.log(`📊 [${this.environment}] Querying ${collectionName} with filter:`, JSON.stringify(filter));
      
      let cursor = collection.find(filter);
      
      if (limit) {
        cursor = cursor.limit(limit);
      }

      const results = await cursor.toArray();
      console.log(`📈 [${this.environment}] Found ${results.length} product review records`);
      
      return results;
    } catch (error) {
      console.error(`❌ [${this.environment}] Error querying product review stats:`, error);
      throw error;
    }
  }

  /**
   * Get product data (price, stock, etc.)
   */
  async getProductData(
    collectionName: string = 'products',
    skuList?: number[],
    storeIds?: string[],
    limit?: number
  ): Promise<ProductData[]> {
    await this.ensureConnection();
    
    try {
      const collection: Collection<ProductData> = this.db!.collection(collectionName);
      
      // Build query filter
      const filter: any = {};
      if (skuList && skuList.length > 0) {
        filter.sku = { $in: skuList };
      }
      if (storeIds && storeIds.length > 0) {
        filter.storeId = { $in: storeIds };
      }

      console.log(`🏪 [${this.environment}] Querying ${collectionName} with filter:`, JSON.stringify(filter));
      
      let cursor = collection.find(filter);
      
      if (limit) {
        cursor = cursor.limit(limit);
      }

      const results = await cursor.toArray();
      console.log(`🛍️ [${this.environment}] Found ${results.length} product records`);
      
      return results;
    } catch (error) {
      console.error(`❌ [${this.environment}] Error querying product data:`, error);
      throw error;
    }
  }

  /**
   * Execute custom aggregation pipeline
   */
  async executeAggregation<T extends Document>(
    collectionName: string,
    pipeline: any[]
  ): Promise<T[]> {
    await this.ensureConnection();
    
    try {
      const collection = this.db!.collection(collectionName);
      console.log(`🔍 [${this.environment}] Executing aggregation on ${collectionName}`);
      
      const results = await collection.aggregate<T>(pipeline).toArray();
      console.log(`📋 [${this.environment}] Aggregation returned ${results.length} results`);
      
      return results;
    } catch (error) {
      console.error(`❌ [${this.environment}] Error executing aggregation:`, error);
      throw error;
    }
  }

  /**
   * Get distinct values for a field
   */
  async getDistinctValues(
    collectionName: string,
    field: string,
    filter: any = {}
  ): Promise<any[]> {
    await this.ensureConnection();
    
    try {
      const collection = this.db!.collection(collectionName);
      console.log(`🔍 [${this.environment}] Getting distinct values for field '${field}' in ${collectionName}`);
      
      const results = await collection.distinct(field, filter);
      console.log(`📋 [${this.environment}] Found ${results.length} distinct values`);
      
      return results;
    } catch (error) {
      console.error(`❌ [${this.environment}] Error getting distinct values:`, error);
      throw error;
    }
  }

  /**
   * Test connection with a simple ping
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.ensureConnection();
      await this.db!.admin().ping();
      console.log(`✅ [${this.environment}] MongoDB connection test successful`);
      return true;
    } catch (error) {
      console.error(`❌ [${this.environment}] MongoDB connection test failed:`, error);
      return false;
    }
  }

  /**
   * Get database statistics
   */
  async getDatabaseStats(): Promise<any> {
    await this.ensureConnection();
    
    try {
      const stats = await this.db!.stats();
      console.log(`📊 [${this.environment}] Database stats:`, {
        collections: stats.collections,
        objects: stats.objects,
        avgObjSize: stats.avgObjSize,
        dataSize: stats.dataSize
      });
      return stats;
    } catch (error) {
      console.error(`❌ [${this.environment}] Error getting database stats:`, error);
      throw error;
    }
  }

  /**
   * Ensure connection is established
   */
  private async ensureConnection(): Promise<void> {
    if (!this.isConnected || !this.client || !this.db) {
      await this.connect();
    }
  }

  /**
   * Get environment identifier
   */
  getEnvironment(): string {
    return this.environment;
  }

  /**
   * Check if connected
   */
  isConnectionActive(): boolean {
    return this.isConnected;
  }
}