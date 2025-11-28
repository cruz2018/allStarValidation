export interface ComparisonResult {
  sku: number;
  storeId: string;
  differences: FieldDifference[];
  status: 'MATCH' | 'DIFFERENT' | 'LAB_ONLY' | 'PROD_ONLY';
  labRecord?: any;
  prodRecord?: any;
}

export interface FieldDifference {
  field: string;
  labValue: any;
  prodValue: any;
  difference?: number | string;
  percentageDiff?: number;
  type: 'NUMERIC' | 'STRING' | 'BOOLEAN' | 'DATE' | 'OBJECT';
  significance: 'CRITICAL' | 'MAJOR' | 'MINOR' | 'INFORMATIONAL';
}

export interface ComparisonSummary {
  totalRecords: number;
  matches: number;
  differences: number;
  labOnlyRecords: number;
  prodOnlyRecords: number;
  fieldSummary: { [fieldName: string]: FieldSummary };
  criticalDifferences: number;
  majorDifferences: number;
  minorDifferences: number;
}

export interface FieldSummary {
  field: string;
  totalComparisons: number;
  differences: number;
  averagePercentageDiff?: number;
  maxDifference?: number;
  minDifference?: number;
  uniqueLabValues: number;
  uniqueProdValues: number;
}

export interface ComparisonOptions {
  ignoreFields?: string[];
  numericTolerance?: number; // Tolerance for numeric comparisons (default: 0.01)
  significanceRules?: { [fieldName: string]: 'CRITICAL' | 'MAJOR' | 'MINOR' | 'INFORMATIONAL' };
  caseSensitive?: boolean;
  dateFormat?: string;
}

export class DataComparisonService {
  private defaultOptions: ComparisonOptions = {
    ignoreFields: ['id', 'lastUpdated', 'createdAt', 'modifiedAt'],
    numericTolerance: 0.01,
    caseSensitive: false,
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
  };

  constructor(private options: ComparisonOptions = {}) {
    this.options = { ...this.defaultOptions, ...options };
  }

  /**
   * Compare LAB and PROD datasets
   */
  compareDatasets<T extends { sku: number; storeId: string }>(
    labData: T[],
    prodData: T[],
    keyFields: string[] = ['sku', 'storeId']
  ): ComparisonResult[] {
    console.log(`🔍 Starting comparison: ${labData.length} LAB records vs ${prodData.length} PROD records`);
    
    // Create maps for efficient lookup
    const labMap = this.createRecordMap(labData, keyFields);
    const prodMap = this.createRecordMap(prodData, keyFields);
    
    // Get all unique keys
    const allKeys = new Set([...labMap.keys(), ...prodMap.keys()]);
    
    const results: ComparisonResult[] = [];
    
    for (const key of allKeys) {
      const labRecord = labMap.get(key);
      const prodRecord = prodMap.get(key);
      
      if (labRecord && prodRecord) {
        // Both records exist - compare them
        const differences = this.compareRecords(labRecord, prodRecord);
        results.push({
          sku: labRecord.sku,
          storeId: labRecord.storeId,
          differences,
          status: differences.length > 0 ? 'DIFFERENT' : 'MATCH',
          labRecord,
          prodRecord
        });
      } else if (labRecord && !prodRecord) {
        // Only in LAB
        results.push({
          sku: labRecord.sku,
          storeId: labRecord.storeId,
          differences: [],
          status: 'LAB_ONLY',
          labRecord,
          prodRecord: undefined
        });
      } else if (!labRecord && prodRecord) {
        // Only in PROD
        results.push({
          sku: prodRecord.sku,
          storeId: prodRecord.storeId,
          differences: [],
          status: 'PROD_ONLY',
          labRecord: undefined,
          prodRecord
        });
      }
    }
    
    console.log(`✅ Comparison completed: ${results.length} total comparisons`);
    return results;
  }

  /**
   * Generate comparison summary
   */
  generateSummary(results: ComparisonResult[]): ComparisonSummary {
    const summary: ComparisonSummary = {
      totalRecords: results.length,
      matches: 0,
      differences: 0,
      labOnlyRecords: 0,
      prodOnlyRecords: 0,
      fieldSummary: {},
      criticalDifferences: 0,
      majorDifferences: 0,
      minorDifferences: 0
    };

    const fieldStats: { [fieldName: string]: {
      differences: number;
      percentageDiffs: number[];
      numericDiffs: number[];
      labValues: Set<any>;
      prodValues: Set<any>;
    }} = {};

    for (const result of results) {
      switch (result.status) {
        case 'MATCH':
          summary.matches++;
          break;
        case 'DIFFERENT':
          summary.differences++;
          break;
        case 'LAB_ONLY':
          summary.labOnlyRecords++;
          break;
        case 'PROD_ONLY':
          summary.prodOnlyRecords++;
          break;
      }

      // Analyze field differences
      for (const diff of result.differences) {
        if (!fieldStats[diff.field]) {
          fieldStats[diff.field] = {
            differences: 0,
            percentageDiffs: [],
            numericDiffs: [],
            labValues: new Set(),
            prodValues: new Set()
          };
        }

        const stats = fieldStats[diff.field];
        stats.differences++;
        stats.labValues.add(diff.labValue);
        stats.prodValues.add(diff.prodValue);

        if (diff.percentageDiff !== undefined) {
          stats.percentageDiffs.push(diff.percentageDiff);
        }

        if (typeof diff.difference === 'number') {
          stats.numericDiffs.push(Math.abs(diff.difference));
        }

        // Count by significance
        switch (diff.significance) {
          case 'CRITICAL':
            summary.criticalDifferences++;
            break;
          case 'MAJOR':
            summary.majorDifferences++;
            break;
          case 'MINOR':
            summary.minorDifferences++;
            break;
        }
      }
    }

    // Build field summary
    for (const [fieldName, stats] of Object.entries(fieldStats)) {
      summary.fieldSummary[fieldName] = {
        field: fieldName,
        totalComparisons: summary.totalRecords,
        differences: stats.differences,
        averagePercentageDiff: stats.percentageDiffs.length > 0 
          ? stats.percentageDiffs.reduce((a, b) => a + b, 0) / stats.percentageDiffs.length 
          : undefined,
        maxDifference: stats.numericDiffs.length > 0 ? Math.max(...stats.numericDiffs) : undefined,
        minDifference: stats.numericDiffs.length > 0 ? Math.min(...stats.numericDiffs) : undefined,
        uniqueLabValues: stats.labValues.size,
        uniqueProdValues: stats.prodValues.size
      };
    }

    return summary;
  }

  /**
   * Filter results by criteria
   */
  filterResults(
    results: ComparisonResult[],
    criteria: {
      status?: ('MATCH' | 'DIFFERENT' | 'LAB_ONLY' | 'PROD_ONLY')[];
      significance?: ('CRITICAL' | 'MAJOR' | 'MINOR' | 'INFORMATIONAL')[];
      fields?: string[];
      skus?: number[];
      storeIds?: string[];
    }
  ): ComparisonResult[] {
    return results.filter(result => {
      // Filter by status
      if (criteria.status && !criteria.status.includes(result.status)) {
        return false;
      }

      // Filter by SKUs
      if (criteria.skus && !criteria.skus.includes(result.sku)) {
        return false;
      }

      // Filter by store IDs
      if (criteria.storeIds && !criteria.storeIds.includes(result.storeId)) {
        return false;
      }

      // Filter by significance
      if (criteria.significance) {
        const hasSignificance = result.differences.some(diff => 
          criteria.significance!.includes(diff.significance)
        );
        if (!hasSignificance && result.status === 'DIFFERENT') {
          return false;
        }
      }

      // Filter by fields
      if (criteria.fields) {
        const hasField = result.differences.some(diff => 
          criteria.fields!.includes(diff.field)
        );
        if (!hasField && result.status === 'DIFFERENT') {
          return false;
        }
      }

      return true;
    });
  }

  /**
   * Compare two individual records
   */
  private compareRecords(labRecord: any, prodRecord: any): FieldDifference[] {
    const differences: FieldDifference[] = [];
    const ignoreFields = this.options.ignoreFields || [];
    
    // Get all unique fields from both records
    const allFields = new Set([
      ...Object.keys(labRecord),
      ...Object.keys(prodRecord)
    ]);

    for (const field of allFields) {
      if (ignoreFields.includes(field)) {
        continue;
      }

      const labValue = labRecord[field];
      const prodValue = prodRecord[field];

      if (!this.valuesAreEqual(labValue, prodValue)) {
        const difference = this.calculateDifference(labValue, prodValue);
        const significance = this.getFieldSignificance(field);
        const type = this.getValueType(labValue, prodValue);

        differences.push({
          field,
          labValue,
          prodValue,
          difference: difference.absolute,
          percentageDiff: difference.percentage,
          type,
          significance
        });
      }
    }

    return differences;
  }

  /**
   * Create record map for efficient lookup
   */
  private createRecordMap<T>(
    records: T[],
    keyFields: string[]
  ): Map<string, T> {
    const map = new Map<string, T>();
    
    for (const record of records) {
      const key = keyFields.map(field => (record as any)[field]).join('|');
      map.set(key, record);
    }
    
    return map;
  }

  /**
   * Check if two values are equal
   */
  private valuesAreEqual(value1: any, value2: any): boolean {
    // Handle null/undefined
    if (value1 == null && value2 == null) return true;
    if (value1 == null || value2 == null) return false;

    // Handle numbers with tolerance
    if (typeof value1 === 'number' && typeof value2 === 'number') {
      const tolerance = this.options.numericTolerance || 0.01;
      return Math.abs(value1 - value2) <= tolerance;
    }

    // Handle strings
    if (typeof value1 === 'string' && typeof value2 === 'string') {
      if (this.options.caseSensitive === false) {
        return value1.toLowerCase() === value2.toLowerCase();
      }
      return value1 === value2;
    }

    // Handle objects/arrays
    if (typeof value1 === 'object' && typeof value2 === 'object') {
      return JSON.stringify(value1) === JSON.stringify(value2);
    }

    // Default comparison
    return value1 === value2;
  }

  /**
   * Calculate difference between two values
   */
  private calculateDifference(value1: any, value2: any): { absolute: any; percentage?: number } {
    // Numeric values
    if (typeof value1 === 'number' && typeof value2 === 'number') {
      const absolute = value2 - value1;
      const percentage = value1 !== 0 ? (absolute / value1) * 100 : undefined;
      return { absolute, percentage };
    }

    // String values
    if (typeof value1 === 'string' && typeof value2 === 'string') {
      return { absolute: `"${value1}" → "${value2}"` };
    }

    // Other types
    return { absolute: `${value1} → ${value2}` };
  }

  /**
   * Get field significance level
   */
  private getFieldSignificance(fieldName: string): 'CRITICAL' | 'MAJOR' | 'MINOR' | 'INFORMATIONAL' {
    const rules = this.options.significanceRules || {};
    return rules[fieldName] || 'INFORMATIONAL';
  }

  /**
   * Get value type
   */
  private getValueType(value1: any, value2: any): 'NUMERIC' | 'STRING' | 'BOOLEAN' | 'DATE' | 'OBJECT' {
    if (typeof value1 === 'number' || typeof value2 === 'number') {
      return 'NUMERIC';
    }
    if (typeof value1 === 'boolean' || typeof value2 === 'boolean') {
      return 'BOOLEAN';
    }
    if (this.isDateString(value1) || this.isDateString(value2)) {
      return 'DATE';
    }
    if (typeof value1 === 'object' || typeof value2 === 'object') {
      return 'OBJECT';
    }
    return 'STRING';
  }

  /**
   * Check if string is a date
   */
  private isDateString(value: any): boolean {
    if (typeof value !== 'string') return false;
    const date = new Date(value);
    return !isNaN(date.getTime()) && !!value.match(/\d{4}-\d{2}-\d{2}/);
  }
}