import fs from 'fs/promises';
import path from 'path';

export interface ExportOptions {
  outputDir?: string;
  fileName?: string;
  pretty?: boolean;
  timestamp?: boolean;
  compress?: boolean;
}

export interface ExportMetadata {
  exportedAt: string;
  environment: string;
  recordCount: number;
  fileSize: number;
  checksum?: string;
  source: 'API' | 'MONGODB';
  description?: string;
}

export class DataExportService {
  constructor(private defaultOutputDir: string = './test-results/allstar-integration') {}

  /**
   * Export data to JSON file
   */
  async exportToJson<T>(
    data: T[],
    environment: 'LAB' | 'PROD',
    dataType: string,
    options: ExportOptions = {}
  ): Promise<{ filePath: string; metadata: ExportMetadata }> {
    try {
      const outputDir = options.outputDir || this.defaultOutputDir;
      const timestamp = options.timestamp !== false ? this.getTimestamp() : '';
      const fileName = options.fileName || `${environment.toLowerCase()}_${dataType}${timestamp ? `_${timestamp}` : ''}.json`;
      
      // Ensure output directory exists
      await this.ensureDirectoryExists(outputDir);
      
      const filePath = path.join(outputDir, fileName);
      
      // Prepare data for export
      const exportData = {
        metadata: {
          exportedAt: new Date().toISOString(),
          environment,
          recordCount: data.length,
          dataType,
          source: 'API' as const,
        },
        data: data
      };

      // Write to file
      const jsonContent = options.pretty !== false 
        ? JSON.stringify(exportData, null, 2)
        : JSON.stringify(exportData);
      
      await fs.writeFile(filePath, jsonContent, 'utf8');
      
      // Get file stats
      const stats = await fs.stat(filePath);
      
      const metadata: ExportMetadata = {
        exportedAt: exportData.metadata.exportedAt,
        environment,
        recordCount: data.length,
        fileSize: stats.size,
        source: 'API',
        description: `${dataType} data from ${environment} environment`
      };

      console.log(`📄 [${environment}] Exported ${data.length} ${dataType} records to: ${filePath}`);
      console.log(`📊 [${environment}] File size: ${this.formatFileSize(stats.size)}`);
      
      return { filePath, metadata };
    } catch (error) {
      console.error(`❌ [${environment}] Error exporting ${dataType} to JSON:`, error);
      throw error;
    }
  }

  /**
   * Import data from JSON file
   */
  async importFromJson<T>(filePath: string): Promise<{ data: T[]; metadata: ExportMetadata }> {
    try {
      console.log(`📂 Loading data from: ${filePath}`);
      
      const fileContent = await fs.readFile(filePath, 'utf8');
      const jsonData = JSON.parse(fileContent);
      
      if (!jsonData.data || !Array.isArray(jsonData.data)) {
        throw new Error('Invalid JSON format: expected data array');
      }

      console.log(`✅ Loaded ${jsonData.data.length} records from: ${path.basename(filePath)}`);
      
      return {
        data: jsonData.data,
        metadata: jsonData.metadata || {
          exportedAt: 'Unknown',
          environment: 'Unknown',
          recordCount: jsonData.data.length,
          fileSize: 0,
          source: 'API'
        }
      };
    } catch (error) {
      console.error(`❌ Error importing from JSON file:`, error);
      throw error;
    }
  }

  /**
   * Export data to CSV file
   */
  async exportToCsv<T extends Record<string, any>>(
    data: T[],
    environment: 'LAB' | 'PROD',
    dataType: string,
    options: ExportOptions = {}
  ): Promise<{ filePath: string; metadata: ExportMetadata }> {
    try {
      if (data.length === 0) {
        throw new Error('Cannot export empty data to CSV');
      }

      const outputDir = options.outputDir || this.defaultOutputDir;
      const timestamp = options.timestamp !== false ? this.getTimestamp() : '';
      const fileName = options.fileName || `${environment.toLowerCase()}_${dataType}${timestamp ? `_${timestamp}` : ''}.csv`;
      
      // Ensure output directory exists
      await this.ensureDirectoryExists(outputDir);
      
      const filePath = path.join(outputDir, fileName);
      
      // Extract headers from first record
      const headers = Object.keys(data[0]);
      
      // Build CSV content
      const csvLines: string[] = [];
      
      // Add header row
      csvLines.push(headers.map(header => this.escapeCsvValue(header)).join(','));
      
      // Add data rows
      for (const record of data) {
        const row = headers.map(header => {
          const value = record[header];
          return this.escapeCsvValue(this.formatCsvValue(value));
        }).join(',');
        csvLines.push(row);
      }
      
      const csvContent = csvLines.join('\n');
      await fs.writeFile(filePath, csvContent, 'utf8');
      
      // Get file stats
      const stats = await fs.stat(filePath);
      
      const metadata: ExportMetadata = {
        exportedAt: new Date().toISOString(),
        environment,
        recordCount: data.length,
        fileSize: stats.size,
        source: 'API',
        description: `${dataType} data from ${environment} environment (CSV format)`
      };

      console.log(`📊 [${environment}] Exported ${data.length} ${dataType} records to CSV: ${filePath}`);
      console.log(`📈 [${environment}] CSV file size: ${this.formatFileSize(stats.size)}`);
      
      return { filePath, metadata };
    } catch (error) {
      console.error(`❌ [${environment}] Error exporting ${dataType} to CSV:`, error);
      throw error;
    }
  }

  /**
   * Create backup of existing file
   */
  async createBackup(filePath: string): Promise<string> {
    try {
      const timestamp = this.getTimestamp();
      const parsedPath = path.parse(filePath);
      const backupPath = path.join(
        parsedPath.dir,
        `${parsedPath.name}_backup_${timestamp}${parsedPath.ext}`
      );
      
      await fs.copyFile(filePath, backupPath);
      console.log(`💾 Created backup: ${backupPath}`);
      
      return backupPath;
    } catch (error) {
      console.error(`❌ Error creating backup:`, error);
      throw error;
    }
  }

  /**
   * List exported files in directory
   */
  async listExportedFiles(
    outputDir: string = this.defaultOutputDir,
    pattern?: string
  ): Promise<{ fileName: string; filePath: string; size: number; modifiedAt: Date }[]> {
    try {
      await this.ensureDirectoryExists(outputDir);
      
      const files = await fs.readdir(outputDir);
      const fileInfos = [];
      
      for (const fileName of files) {
        if (pattern && !fileName.includes(pattern)) {
          continue;
        }
        
        if (fileName.endsWith('.json') || fileName.endsWith('.csv')) {
          const filePath = path.join(outputDir, fileName);
          const stats = await fs.stat(filePath);
          
          fileInfos.push({
            fileName,
            filePath,
            size: stats.size,
            modifiedAt: stats.mtime
          });
        }
      }
      
      // Sort by modification date (newest first)
      fileInfos.sort((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime());
      
      console.log(`📁 Found ${fileInfos.length} exported files in: ${outputDir}`);
      
      return fileInfos;
    } catch (error) {
      console.error(`❌ Error listing exported files:`, error);
      throw error;
    }
  }

  /**
   * Clean up old export files
   */
  async cleanupOldFiles(
    outputDir: string = this.defaultOutputDir,
    maxAgeHours: number = 24,
    keepLatest: number = 5
  ): Promise<number> {
    try {
      const files = await this.listExportedFiles(outputDir);
      const now = new Date().getTime();
      const maxAge = maxAgeHours * 60 * 60 * 1000;
      
      let deletedCount = 0;
      
      // Keep the latest files, delete older ones
      const filesToDelete = files.slice(keepLatest).filter(file => {
        const age = now - file.modifiedAt.getTime();
        return age > maxAge;
      });
      
      for (const file of filesToDelete) {
        await fs.unlink(file.filePath);
        console.log(`🗑️ Deleted old file: ${file.fileName}`);
        deletedCount++;
      }
      
      console.log(`🧹 Cleanup completed: ${deletedCount} files deleted`);
      
      return deletedCount;
    } catch (error) {
      console.error(`❌ Error during cleanup:`, error);
      throw error;
    }
  }

  /**
   * Ensure directory exists
   */
  private async ensureDirectoryExists(dirPath: string): Promise<void> {
    try {
      await fs.access(dirPath);
    } catch {
      await fs.mkdir(dirPath, { recursive: true });
      console.log(`📁 Created directory: ${dirPath}`);
    }
  }

  /**
   * Get formatted timestamp
   */
  private getTimestamp(): string {
    const now = new Date();
    return now.toISOString()
      .replace(/[:.]/g, '-')
      .replace(/T/, '_')
      .substring(0, 19);
  }

  /**
   * Format file size for display
   */
  private formatFileSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(2)} ${units[unitIndex]}`;
  }

  /**
   * Escape CSV value
   */
  private escapeCsvValue(value: string): string {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }

  /**
   * Format value for CSV
   */
  private formatCsvValue(value: any): string {
    if (value === null || value === undefined) {
      return '';
    }
    
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    
    return String(value);
  }
}