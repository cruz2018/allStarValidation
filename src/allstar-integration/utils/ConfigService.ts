export interface AllStarTestConfig {
  // MongoDB Configuration
  mongodb: {
    lab: {
      connectionString: string;
      database: string;
      collections: {
        products: string;
        reviews: string;
        stores: string;
      };
    };
    prod: {
      connectionString: string;
      database: string;
      collections: {
        products: string;
        reviews: string;
        stores: string;
      };
    };
  };

  // API Configuration
  api: {
    lab: {
      baseUrl: string;
      username: string;
      password: string;
      timeout: number;
      retries: number;
    };
    prod: {
      baseUrl: string;
      username: string;
      password: string;
      timeout: number;
      retries: number;
    };
  };

  // Hanshow API Configuration
  hanshow: {
    lab: {
      baseUrl: string;
      username: string;
      password: string;
      timeout: number;
      retries: number;
    };
    prod: {
      baseUrl: string;
      username: string;
      password: string;
      timeout: number;
      retries: number;
    };
    comparison: {
      sinceDateFilter?: string;
      includeStores: boolean;
      includeProducts: boolean;
      defaultStoreCode: string;
      testStoreCodes?: string[];
    };
  };

  // Test Configuration
  test: {
    outputDirectory: string;
    maxRecords: number;
    testSkus?: number[];
    testStoreIds?: string[];
    comparisonOptions: {
      ignoreFields: string[];
      numericTolerance: number;
      caseSensitive: boolean;
      significanceRules: { [fieldName: string]: 'CRITICAL' | 'MAJOR' | 'MINOR' | 'INFORMATIONAL' };
    };
    reportOptions: {
      includeMatches: boolean;
      includeSummary: boolean;
      maxRows: number;
    };
  };

  // Data Sources
  dataSources: {
    preferredSource: 'API' | 'MONGODB' | 'BOTH';
    fallbackSource: 'API' | 'MONGODB';
  };

  // Performance
  performance: {
    batchSize: number;
    parallelRequests: number;
    requestDelay: number;
  };
}

export class ConfigService {
  private config: AllStarTestConfig;

  constructor() {
    this.config = this.loadConfiguration();
  }

  /**
   * Load configuration from environment variables
   */
  private loadConfiguration(): AllStarTestConfig {
    return {
      mongodb: {
        lab: {
          connectionString: process.env.ALLSTAR_LAB_MONGO_URI || 'mongodb://localhost:27017/allstar_lab',
          database: process.env.ALLSTAR_LAB_MONGO_DB || 'allstar_lab',
          collections: {
            products: process.env.ALLSTAR_LAB_PRODUCTS_COLLECTION || 'products',
            reviews: process.env.ALLSTAR_LAB_REVIEWS_COLLECTION || 'product_review_stats',
            stores: process.env.ALLSTAR_LAB_STORES_COLLECTION || 'stores'
          }
        },
        prod: {
          connectionString: process.env.ALLSTAR_PROD_MONGO_URI || 'mongodb://localhost:27017/allstar_prod',
          database: process.env.ALLSTAR_PROD_MONGO_DB || 'allstar_prod',
          collections: {
            products: process.env.ALLSTAR_PROD_PRODUCTS_COLLECTION || 'products',
            reviews: process.env.ALLSTAR_PROD_REVIEWS_COLLECTION || 'product_review_stats',
            stores: process.env.ALLSTAR_PROD_STORES_COLLECTION || 'stores'
          }
        }
      },

      api: {
        lab: {
          baseUrl: process.env.ALLSTAR_LAB_API_URL || 'https://leroymerlin-lab.hanshowcloud.net/proxy/allstar',
          username: process.env.ALLSTAR_LAB_API_USERNAME || '',
          password: process.env.ALLSTAR_LAB_API_PASSWORD || '',
          timeout: parseInt(process.env.ALLSTAR_LAB_API_TIMEOUT || '30000'),
          retries: parseInt(process.env.ALLSTAR_LAB_API_RETRIES || '3')
        },
        prod: {
          baseUrl: process.env.ALLSTAR_PROD_API_URL || 'https://allstar-prod-api.example.com',
          username: process.env.ALLSTAR_PROD_API_USERNAME || '',
          password: process.env.ALLSTAR_PROD_API_PASSWORD || '',
          timeout: parseInt(process.env.ALLSTAR_PROD_API_TIMEOUT || '30000'),
          retries: parseInt(process.env.ALLSTAR_PROD_API_RETRIES || '3')
        }
      },

      hanshow: {
        lab: {
          baseUrl: process.env.HANSHOW_LAB_URL || 'https://leroymerlin-lab.hanshowcloud.net',
          username: process.env.HANSHOW_LAB_USERNAME || '',
          password: process.env.HANSHOW_LAB_PASSWORD || '',
          timeout: parseInt(process.env.HANSHOW_LAB_TIMEOUT || '30000'),
          retries: parseInt(process.env.HANSHOW_LAB_RETRIES || '3')
        },
        prod: {
          baseUrl: process.env.HANSHOW_PROD_URL || 'https://leroymerlin-prd.hanshowcloud.net',
          username: process.env.HANSHOW_PROD_USERNAME || '',
          password: process.env.HANSHOW_PROD_PASSWORD || '',
          timeout: parseInt(process.env.HANSHOW_PROD_TIMEOUT || '30000'),
          retries: parseInt(process.env.HANSHOW_PROD_RETRIES || '3')
        },
        comparison: {
          sinceDateFilter: process.env.HANSHOW_COMPARE_SINCE_DATE,
          includeStores: process.env.HANSHOW_INCLUDE_STORES !== 'false',
          includeProducts: process.env.HANSHOW_INCLUDE_PRODUCTS !== 'false',
          defaultStoreCode: process.env.HANSHOW_DEFAULT_STORE_CODE || '002',
          testStoreCodes: this.parseStringArray(process.env.HANSHOW_TEST_STORE_CODES)
        }
      },

      test: {
        outputDirectory: process.env.ALLSTAR_OUTPUT_DIR || './test-results/allstar-integration',
        maxRecords: parseInt(process.env.ALLSTAR_MAX_RECORDS || '10000'),
        testSkus: this.parseNumberArray(process.env.ALLSTAR_TEST_SKUS),
        testStoreIds: this.parseStringArray(process.env.ALLSTAR_TEST_STORE_IDS),
        comparisonOptions: {
          ignoreFields: this.parseStringArray(process.env.ALLSTAR_IGNORE_FIELDS) || 
            ['id', 'lastUpdated', 'createdAt', 'modifiedAt', '_id'],
          numericTolerance: parseFloat(process.env.ALLSTAR_NUMERIC_TOLERANCE || '0.01'),
          caseSensitive: process.env.ALLSTAR_CASE_SENSITIVE === 'true',
          significanceRules: {
            'price': 'CRITICAL',
            'stockTotal': 'CRITICAL',
            'stockAvailable': 'CRITICAL',
            'averageOverallRating': 'MAJOR',
            'totalReviewCount': 'MAJOR',
            'recommendedCount': 'MINOR',
            'notRecommendedCount': 'MINOR',
            'name': 'MINOR',
            'status': 'MAJOR',
            'category': 'INFORMATIONAL',
            'brand': 'INFORMATIONAL'
          }
        },
        reportOptions: {
          includeMatches: process.env.ALLSTAR_INCLUDE_MATCHES === 'true',
          includeSummary: process.env.ALLSTAR_INCLUDE_SUMMARY !== 'false', // Default true
          maxRows: parseInt(process.env.ALLSTAR_REPORT_MAX_ROWS || '50000')
        }
      },

      dataSources: {
        preferredSource: (process.env.ALLSTAR_PREFERRED_SOURCE as 'API' | 'MONGODB' | 'BOTH') || 'API',
        fallbackSource: (process.env.ALLSTAR_FALLBACK_SOURCE as 'API' | 'MONGODB') || 'MONGODB'
      },

      performance: {
        batchSize: parseInt(process.env.ALLSTAR_BATCH_SIZE || '100'),
        parallelRequests: parseInt(process.env.ALLSTAR_PARALLEL_REQUESTS || '5'),
        requestDelay: parseInt(process.env.ALLSTAR_REQUEST_DELAY || '100')
      }
    };
  }

  /**
   * Parse comma-separated string to number array
   */
  private parseNumberArray(value?: string): number[] | undefined {
    if (!value || value.trim() === '') return undefined;
    return value.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
  }

  /**
   * Parse comma-separated string to string array
   */
  private parseStringArray(value?: string): string[] | undefined {
    if (!value || value.trim() === '') return undefined;
    return value.split(',').map(s => s.trim()).filter(s => s.length > 0);
  }

  /**
   * Get full configuration
   */
  getConfig(): AllStarTestConfig {
    return this.config;
  }

  /**
   * Get MongoDB configuration for specific environment
   */
  getMongoConfig(environment: 'LAB' | 'PROD') {
    return environment === 'LAB' ? this.config.mongodb.lab : this.config.mongodb.prod;
  }

  /**
   * Get API configuration for specific environment
   */
  getApiConfig(environment: 'LAB' | 'PROD') {
    return environment === 'LAB' ? this.config.api.lab : this.config.api.prod;
  }

  /**
   * Get Hanshow API configuration for specific environment
   */
  getHanshowConfig(environment: 'LAB' | 'PROD') {
    return environment === 'LAB' ? this.config.hanshow.lab : this.config.hanshow.prod;
  }

  /**
   * Get Hanshow comparison configuration
   */
  getHanshowComparisonConfig() {
    return this.config.hanshow.comparison;
  }

  /**
   * Get test configuration
   */
  getTestConfig() {
    return this.config.test;
  }

  /**
   * Get data source configuration
   */
  getDataSourceConfig() {
    return this.config.dataSources;
  }

  /**
   * Get performance configuration
   */
  getPerformanceConfig() {
    return this.config.performance;
  }

  /**
   * Validate configuration
   */
  validateConfig(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate MongoDB connections
    if (!this.config.mongodb.lab.connectionString) {
      errors.push('LAB MongoDB connection string is required (ALLSTAR_LAB_MONGO_URI)');
    }
    if (!this.config.mongodb.prod.connectionString) {
      errors.push('PROD MongoDB connection string is required (ALLSTAR_PROD_MONGO_URI)');
    }

    // Validate API configurations
    if (!this.config.api.lab.baseUrl) {
      errors.push('LAB API base URL is required (ALLSTAR_LAB_API_URL)');
    }
    if (!this.config.api.prod.baseUrl) {
      errors.push('PROD API base URL is required (ALLSTAR_PROD_API_URL)');
    }

    // Validate Hanshow API configurations
    if (!this.config.hanshow.lab.baseUrl) {
      errors.push('LAB Hanshow URL is required (HANSHOW_LAB_URL)');
    }
    if (!this.config.hanshow.prod.baseUrl) {
      errors.push('PROD Hanshow URL is required (HANSHOW_PROD_URL)');
    }
    if (!this.config.hanshow.lab.username) {
      errors.push('LAB Hanshow username is required (HANSHOW_LAB_USERNAME)');
    }
    if (!this.config.hanshow.prod.username) {
      errors.push('PROD Hanshow username is required (HANSHOW_PROD_USERNAME)');
    }
    if (!this.config.hanshow.lab.password) {
      errors.push('LAB Hanshow password is required (HANSHOW_LAB_PASSWORD)');
    }
    if (!this.config.hanshow.prod.password) {
      errors.push('PROD Hanshow password is required (HANSHOW_PROD_PASSWORD)');
    }

    // Validate API keys if API is being used
    if (this.config.dataSources.preferredSource === 'API' || this.config.dataSources.fallbackSource === 'API') {
      if (!this.config.api.lab.username) {
        errors.push('LAB API username is required when using API source (ALLSTAR_LAB_API_USERNAME)');
      }
      if (!this.config.api.prod.username) {
        errors.push('PROD API username is required when using API source (ALLSTAR_PROD_API_USERNAME)');
      }
    }

    // Validate numeric values
    if (this.config.test.maxRecords <= 0) {
      errors.push('Max records must be greater than 0');
    }
    if (this.config.performance.batchSize <= 0) {
      errors.push('Batch size must be greater than 0');
    }
    if (this.config.performance.parallelRequests <= 0) {
      errors.push('Parallel requests must be greater than 0');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Print configuration summary
   */
  printConfigSummary(): void {
    console.log('📋 AllStar Integration Test Configuration:');
    console.log('==========================================');
    console.log(`🔧 Preferred Data Source: ${this.config.dataSources.preferredSource}`);
    console.log(`📊 Max Records: ${this.config.test.maxRecords.toLocaleString()}`);
    console.log(`📁 Output Directory: ${this.config.test.outputDirectory}`);
    console.log(`🏪 Test Store IDs: ${this.config.test.testStoreIds?.join(', ') || 'All stores'}`);
    console.log(`🏷️ Test SKUs: ${this.config.test.testSkus?.length || 'All SKUs'} SKUs`);
    console.log(`⚡ Batch Size: ${this.config.performance.batchSize}`);
    console.log(`🔄 Parallel Requests: ${this.config.performance.parallelRequests}`);
    console.log(`📈 Include Matches in Reports: ${this.config.test.reportOptions.includeMatches}`);
    console.log('\n🏪 Hanshow Configuration:');
    console.log(`📅 Compare Since Date: ${this.config.hanshow.comparison.sinceDateFilter || 'Not set'}`);
    console.log(`🏬 Default Store Code: ${this.config.hanshow.comparison.defaultStoreCode}`);
    console.log(`🏪 Test Store Codes: ${this.config.hanshow.comparison.testStoreCodes?.join(', ') || 'Default store only'}`);
    console.log(`📦 Include Products: ${this.config.hanshow.comparison.includeProducts}`);
    console.log(`🏬 Include Stores: ${this.config.hanshow.comparison.includeStores}`);
    console.log('==========================================');
  }
}