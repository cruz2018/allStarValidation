import { ComparisonResult, ComparisonSummary, FieldDifference } from './DataComparisonService';
import { DataExportService } from './DataExportService';

export interface ReportOptions {
  outputDir?: string;
  includeMatches?: boolean;
  includeSummary?: boolean;
  fieldOrder?: string[];
  maxRows?: number;
  groupByField?: string;
}

export interface ReportRow {
  sku: number;
  storeId: string;
  status: string;
  field?: string;
  labValue?: any;
  prodValue?: any;
  difference?: any;
  percentageDiff?: number;
  significance?: string;
  type?: string;
}

export class ReportGeneratorService {
  private exportService: DataExportService;

  constructor(outputDir: string = './test-results/allstar-integration') {
    this.exportService = new DataExportService(outputDir);
  }

  /**
   * Generate comprehensive CSV report with differences
   */
  async generateDifferencesReport(
    results: ComparisonResult[],
    summary: ComparisonSummary,
    options: ReportOptions = {}
  ): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const fileName = `allstar_differences_report_${timestamp}.csv`;

    console.log(`📊 Generating differences report: ${fileName}`);

    // Prepare data rows
    const reportRows: ReportRow[] = [];

    for (const result of results) {
      // Skip matches if not requested
      if (result.status === 'MATCH' && !options.includeMatches) {
        continue;
      }

      if (result.differences.length === 0) {
        // Records with no differences (matches, lab-only, prod-only)
        reportRows.push({
          sku: result.sku,
          storeId: result.storeId,
          status: result.status,
          field: 'N/A',
          labValue: result.status === 'PROD_ONLY' ? 'N/A' : 'Present',
          prodValue: result.status === 'LAB_ONLY' ? 'N/A' : 'Present',
          difference: 'N/A',
          percentageDiff: undefined,
          significance: 'N/A',
          type: 'N/A'
        });
      } else {
        // Records with differences - one row per difference
        for (const diff of result.differences) {
          reportRows.push({
            sku: result.sku,
            storeId: result.storeId,
            status: result.status,
            field: diff.field,
            labValue: this.formatValue(diff.labValue),
            prodValue: this.formatValue(diff.prodValue),
            difference: this.formatValue(diff.difference),
            percentageDiff: diff.percentageDiff ? Math.round(diff.percentageDiff * 100) / 100 : undefined,
            significance: diff.significance,
            type: diff.type
          });
        }
      }
    }

    // Apply limits
    if (options.maxRows && reportRows.length > options.maxRows) {
      console.log(`⚠️ Limiting report to ${options.maxRows} rows (total: ${reportRows.length})`);
      reportRows.splice(options.maxRows);
    }

    // Generate CSV
    const { filePath } = await this.exportService.exportToCsv(
      reportRows,
      'LAB',
      'differences',
      { 
        outputDir: options.outputDir,
        fileName 
      }
    );

    console.log(`✅ Differences report generated: ${filePath}`);
    return filePath;
  }

  /**
   * Generate summary report
   */
  async generateSummaryReport(
    summary: ComparisonSummary,
    options: ReportOptions = {}
  ): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const fileName = `allstar_summary_report_${timestamp}.csv`;

    console.log(`📈 Generating summary report: ${fileName}`);

    // Overall summary rows
    const summaryRows = [
      { metric: 'Total Records', value: summary.totalRecords, percentage: '100%' },
      { metric: 'Matches', value: summary.matches, percentage: `${(summary.matches / summary.totalRecords * 100).toFixed(2)}%` },
      { metric: 'Differences', value: summary.differences, percentage: `${(summary.differences / summary.totalRecords * 100).toFixed(2)}%` },
      { metric: 'LAB Only', value: summary.labOnlyRecords, percentage: `${(summary.labOnlyRecords / summary.totalRecords * 100).toFixed(2)}%` },
      { metric: 'PROD Only', value: summary.prodOnlyRecords, percentage: `${(summary.prodOnlyRecords / summary.totalRecords * 100).toFixed(2)}%` },
      { metric: 'Critical Differences', value: summary.criticalDifferences, percentage: '' },
      { metric: 'Major Differences', value: summary.majorDifferences, percentage: '' },
      { metric: 'Minor Differences', value: summary.minorDifferences, percentage: '' }
    ];

    const { filePath } = await this.exportService.exportToCsv(
      summaryRows,
      'LAB',
      'summary',
      { 
        outputDir: options.outputDir,
        fileName 
      }
    );

    console.log(`✅ Summary report generated: ${filePath}`);
    return filePath;
  }

  /**
   * Generate field-level analysis report
   */
  async generateFieldAnalysisReport(
    summary: ComparisonSummary,
    options: ReportOptions = {}
  ): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const fileName = `allstar_field_analysis_${timestamp}.csv`;

    console.log(`🔍 Generating field analysis report: ${fileName}`);

    // Field analysis rows
    const fieldRows = Object.values(summary.fieldSummary).map(field => ({
      fieldName: field.field,
      totalComparisons: field.totalComparisons,
      differences: field.differences,
      differencePercentage: `${(field.differences / field.totalComparisons * 100).toFixed(2)}%`,
      averagePercentageDiff: field.averagePercentageDiff ? `${field.averagePercentageDiff.toFixed(2)}%` : 'N/A',
      maxDifference: field.maxDifference || 'N/A',
      minDifference: field.minDifference || 'N/A',
      uniqueLabValues: field.uniqueLabValues,
      uniqueProdValues: field.uniqueProdValues,
      valueVariation: field.uniqueLabValues === field.uniqueProdValues ? 'Same' : 'Different'
    }));

    // Sort by number of differences (descending)
    fieldRows.sort((a, b) => b.differences - a.differences);

    const { filePath } = await this.exportService.exportToCsv(
      fieldRows,
      'LAB',
      'field_analysis',
      { 
        outputDir: options.outputDir,
        fileName 
      }
    );

    console.log(`✅ Field analysis report generated: ${filePath}`);
    return filePath;
  }

  /**
   * Generate SKU-level report grouped by SKU
   */
  async generateSkuReport(
    results: ComparisonResult[],
    options: ReportOptions = {}
  ): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const fileName = `allstar_sku_report_${timestamp}.csv`;

    console.log(`🏷️ Generating SKU-level report: ${fileName}`);

    // Group by SKU
    const skuMap = new Map<number, {
      sku: number;
      totalStores: number;
      matchingStores: number;
      differentStores: number;
      labOnlyStores: number;
      prodOnlyStores: number;
      criticalDifferences: number;
      majorDifferences: number;
      minorDifferences: number;
    }>();

    for (const result of results) {
      if (!skuMap.has(result.sku)) {
        skuMap.set(result.sku, {
          sku: result.sku,
          totalStores: 0,
          matchingStores: 0,
          differentStores: 0,
          labOnlyStores: 0,
          prodOnlyStores: 0,
          criticalDifferences: 0,
          majorDifferences: 0,
          minorDifferences: 0
        });
      }

      const skuData = skuMap.get(result.sku)!;
      skuData.totalStores++;

      switch (result.status) {
        case 'MATCH':
          skuData.matchingStores++;
          break;
        case 'DIFFERENT':
          skuData.differentStores++;
          break;
        case 'LAB_ONLY':
          skuData.labOnlyStores++;
          break;
        case 'PROD_ONLY':
          skuData.prodOnlyStores++;
          break;
      }

      // Count differences by significance
      for (const diff of result.differences) {
        switch (diff.significance) {
          case 'CRITICAL':
            skuData.criticalDifferences++;
            break;
          case 'MAJOR':
            skuData.majorDifferences++;
            break;
          case 'MINOR':
            skuData.minorDifferences++;
            break;
        }
      }
    }

    // Convert to array and add calculated fields
    const skuRows = Array.from(skuMap.values()).map(sku => ({
      ...sku,
      matchPercentage: `${(sku.matchingStores / sku.totalStores * 100).toFixed(2)}%`,
      hasIssues: sku.differentStores > 0 || sku.labOnlyStores > 0 || sku.prodOnlyStores > 0 ? 'Yes' : 'No',
      issueScore: sku.criticalDifferences * 3 + sku.majorDifferences * 2 + sku.minorDifferences * 1
    }));

    // Sort by issue score (descending) then by SKU
    skuRows.sort((a, b) => b.issueScore - a.issueScore || a.sku - b.sku);

    const { filePath } = await this.exportService.exportToCsv(
      skuRows,
      'LAB',
      'sku_analysis',
      { 
        outputDir: options.outputDir,
        fileName 
      }
    );

    console.log(`✅ SKU report generated: ${filePath}`);
    return filePath;
  }

  /**
   * Generate store-level report grouped by store
   */
  async generateStoreReport(
    results: ComparisonResult[],
    options: ReportOptions = {}
  ): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const fileName = `allstar_store_report_${timestamp}.csv`;

    console.log(`🏪 Generating store-level report: ${fileName}`);

    // Group by store
    const storeMap = new Map<string, {
      storeId: string;
      totalSkus: number;
      matchingSkus: number;
      differentSkus: number;
      labOnlySkus: number;
      prodOnlySkus: number;
      criticalDifferences: number;
      majorDifferences: number;
      minorDifferences: number;
    }>();

    for (const result of results) {
      if (!storeMap.has(result.storeId)) {
        storeMap.set(result.storeId, {
          storeId: result.storeId,
          totalSkus: 0,
          matchingSkus: 0,
          differentSkus: 0,
          labOnlySkus: 0,
          prodOnlySkus: 0,
          criticalDifferences: 0,
          majorDifferences: 0,
          minorDifferences: 0
        });
      }

      const storeData = storeMap.get(result.storeId)!;
      storeData.totalSkus++;

      switch (result.status) {
        case 'MATCH':
          storeData.matchingSkus++;
          break;
        case 'DIFFERENT':
          storeData.differentSkus++;
          break;
        case 'LAB_ONLY':
          storeData.labOnlySkus++;
          break;
        case 'PROD_ONLY':
          storeData.prodOnlySkus++;
          break;
      }

      // Count differences by significance
      for (const diff of result.differences) {
        switch (diff.significance) {
          case 'CRITICAL':
            storeData.criticalDifferences++;
            break;
          case 'MAJOR':
            storeData.majorDifferences++;
            break;
          case 'MINOR':
            storeData.minorDifferences++;
            break;
        }
      }
    }

    // Convert to array and add calculated fields
    const storeRows = Array.from(storeMap.values()).map(store => ({
      ...store,
      matchPercentage: `${(store.matchingSkus / store.totalSkus * 100).toFixed(2)}%`,
      hasIssues: store.differentSkus > 0 || store.labOnlySkus > 0 || store.prodOnlySkus > 0 ? 'Yes' : 'No',
      issueScore: store.criticalDifferences * 3 + store.majorDifferences * 2 + store.minorDifferences * 1
    }));

    // Sort by issue score (descending) then by store ID
    storeRows.sort((a, b) => b.issueScore - a.issueScore || a.storeId.localeCompare(b.storeId));

    const { filePath } = await this.exportService.exportToCsv(
      storeRows,
      'LAB',
      'store_analysis',
      { 
        outputDir: options.outputDir,
        fileName 
      }
    );

    console.log(`✅ Store report generated: ${filePath}`);
    return filePath;
  }

  /**
   * Generate all reports in one go
   */
  async generateAllReports(
    results: ComparisonResult[],
    summary: ComparisonSummary,
    options: ReportOptions = {}
  ): Promise<{
    differencesReport: string;
    summaryReport: string;
    fieldAnalysisReport: string;
    skuReport: string;
    storeReport: string;
  }> {
    console.log(`📋 Generating all reports...`);

    const [
      differencesReport,
      summaryReport,
      fieldAnalysisReport,
      skuReport,
      storeReport
    ] = await Promise.all([
      this.generateDifferencesReport(results, summary, options),
      this.generateSummaryReport(summary, options),
      this.generateFieldAnalysisReport(summary, options),
      this.generateSkuReport(results, options),
      this.generateStoreReport(results, options)
    ]);

    console.log(`✅ All reports generated successfully!`);

    return {
      differencesReport,
      summaryReport,
      fieldAnalysisReport,
      skuReport,
      storeReport
    };
  }

  /**
   * Format value for display in reports
   */
  private formatValue(value: any): string {
    if (value === null || value === undefined) {
      return 'NULL';
    }
    
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    
    if (typeof value === 'number') {
      return value.toString();
    }
    
    return String(value);
  }
}