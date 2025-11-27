import { AllStarApiService, AllStarProduct } from './AllStarApiService';
import { LocusApiService, Store } from './LocusApiService';

export interface ProductComparison {
  sku: number;
  storeCode: string;
  storeName: string;
  labProduct: AllStarProduct | null;
  prodProduct: AllStarProduct | null;
  hasDiscrepancy: boolean;
  discrepancies: string[];
}

export interface ComparisonSummary {
  totalStores: number;
  storesWithProducts: number;
  totalCommonProducts: number;
  productsWithDiscrepancies: number;
  discrepancyRate: number;
  topDiscrepancies: ProductComparison[];
}

export class ProductComparisonService {
  constructor(
    private labApiService: AllStarApiService,
    private prodApiService: AllStarApiService,
    private locusApiService: LocusApiService
  ) {}

  /**
   * Compare products with same SKU between LAB and PROD environments
   * for all stores in Spain
   */
  async compareProductsAcrossAllStores(
    sampleSize: number = 100
  ): Promise<{
    comparisons: ProductComparison[];
    summary: ComparisonSummary;
    stores: Store[];
  }> {
    console.log(`🔍 Starting product comparison across all stores...`);

    // 1. Get all stores in Spain
    const stores = await this.locusApiService.getAllStoresInSpain();
    console.log(`🏪 Found ${stores.length} stores in Spain`);

    // 2. Initialize APIs
    await Promise.all([
      this.labApiService.initialize(),
      this.prodApiService.initialize()
    ]);

    const allComparisons: ProductComparison[] = [];
    let storesWithProducts = 0;

    // 3. Process each store (limit to first 5 stores for demo)
    const storesToProcess = stores.slice(0, 5); // Limit for performance in demo
    console.log(`📊 Processing ${storesToProcess.length} stores for comparison...`);

    for (const store of storesToProcess) {
      console.log(`\n🏬 Processing store: ${store.name} (${store.storeCode})`);
      
      try {
        const storeComparisons = await this.compareProductsForStore(
          store,
          Math.floor(sampleSize / storesToProcess.length)
        );
        
        if (storeComparisons.length > 0) {
          allComparisons.push(...storeComparisons);
          storesWithProducts++;
          console.log(`   ✅ Found ${storeComparisons.length} common products for comparison`);
        } else {
          console.log(`   ⚠️ No common products found for this store`);
        }
      } catch (error) {
        console.error(`   ❌ Error processing store ${store.storeCode}:`, error);
      }
    }

    // 4. Generate summary
    const summary = this.generateComparisonSummary(allComparisons, stores.length, storesWithProducts);

    console.log(`\n📈 Comparison Summary:`);
    console.log(`   - Total stores: ${summary.totalStores}`);
    console.log(`   - Stores with products: ${summary.storesWithProducts}`);
    console.log(`   - Common products compared: ${summary.totalCommonProducts}`);
    console.log(`   - Products with discrepancies: ${summary.productsWithDiscrepancies}`);
    console.log(`   - Discrepancy rate: ${summary.discrepancyRate.toFixed(2)}%`);

    return {
      comparisons: allComparisons,
      summary,
      stores
    };
  }

  /**
   * Compare products for a specific store
   */
  private async compareProductsForStore(
    store: Store,
    sampleSize: number = 20
  ): Promise<ProductComparison[]> {
    try {
      // Get products from both environments for this store
      const [labProducts, prodProducts] = await Promise.all([
        this.labApiService.getAllProducts([store.storeCode], sampleSize),
        this.prodApiService.getAllProducts([store.storeCode], sampleSize)
      ]);

      // Find common SKUs between both environments
      const labSkus = new Set(labProducts.map(p => p.sku));
      const prodSkus = new Set(prodProducts.map(p => p.sku));
      const commonSkus = Array.from(labSkus).filter(sku => prodSkus.has(sku));

      console.log(`   📦 LAB: ${labProducts.length} products, PROD: ${prodProducts.length} products`);
      console.log(`   🔗 Common SKUs: ${commonSkus.length}`);

      if (commonSkus.length === 0) {
        return [];
      }

      // Create product maps for quick lookup
      const labProductMap = new Map(labProducts.map(p => [p.sku, p]));
      const prodProductMap = new Map(prodProducts.map(p => [p.sku, p]));

      // Compare common products
      const comparisons: ProductComparison[] = [];

      for (const sku of commonSkus.slice(0, Math.min(10, commonSkus.length))) { // Limit to 10 per store
        const labProduct = labProductMap.get(sku)!;
        const prodProduct = prodProductMap.get(sku)!;

        const comparison = this.compareProducts(labProduct, prodProduct, store);
        comparisons.push(comparison);
      }

      return comparisons;
    } catch (error) {
      console.error(`Error comparing products for store ${store.storeCode}:`, error);
      return [];
    }
  }

  /**
   * Compare two products with the same SKU
   */
  private compareProducts(
    labProduct: AllStarProduct,
    prodProduct: AllStarProduct,
    store: Store
  ): ProductComparison {
    const discrepancies: string[] = [];

    // Compare key fields
    if (labProduct.name !== prodProduct.name) {
      discrepancies.push(`Name: LAB="${labProduct.name}" vs PROD="${prodProduct.name}"`);
    }

    if (Math.abs(labProduct.price - prodProduct.price) > 0.01) {
      discrepancies.push(`Price: LAB=${labProduct.price}€ vs PROD=${prodProduct.price}€`);
    }

    if (labProduct.stockTotal !== prodProduct.stockTotal) {
      discrepancies.push(`Stock Total: LAB=${labProduct.stockTotal} vs PROD=${prodProduct.stockTotal}`);
    }

    if (labProduct.stockAvailable !== prodProduct.stockAvailable) {
      discrepancies.push(`Stock Available: LAB=${labProduct.stockAvailable} vs PROD=${prodProduct.stockAvailable}`);
    }

    if (Math.abs(labProduct.averageOverallRating - prodProduct.averageOverallRating) > 0.1) {
      discrepancies.push(`Rating: LAB=${labProduct.averageOverallRating} vs PROD=${prodProduct.averageOverallRating}`);
    }

    if (labProduct.status !== prodProduct.status) {
      discrepancies.push(`Status: LAB="${labProduct.status}" vs PROD="${prodProduct.status}"`);
    }

    return {
      sku: labProduct.sku,
      storeCode: store.storeCode,
      storeName: store.name,
      labProduct,
      prodProduct,
      hasDiscrepancy: discrepancies.length > 0,
      discrepancies
    };
  }

  /**
   * Generate comparison summary
   */
  private generateComparisonSummary(
    comparisons: ProductComparison[],
    totalStores: number,
    storesWithProducts: number
  ): ComparisonSummary {
    const productsWithDiscrepancies = comparisons.filter(c => c.hasDiscrepancy).length;
    const discrepancyRate = comparisons.length > 0 ? (productsWithDiscrepancies / comparisons.length) * 100 : 0;

    // Get top discrepancies (products with most discrepancies)
    const topDiscrepancies = comparisons
      .filter(c => c.hasDiscrepancy)
      .sort((a, b) => b.discrepancies.length - a.discrepancies.length)
      .slice(0, 10);

    return {
      totalStores,
      storesWithProducts,
      totalCommonProducts: comparisons.length,
      productsWithDiscrepancies,
      discrepancyRate,
      topDiscrepancies
    };
  }

  /**
   * Find common SKUs between LAB and PROD for a specific store
   */
  async findCommonSkusForStore(
    storeCode: string,
    limit: number = 100
  ): Promise<{
    commonSkus: number[];
    labTotal: number;
    prodTotal: number;
    commonCount: number;
  }> {
    await Promise.all([
      this.labApiService.initialize(),
      this.prodApiService.initialize()
    ]);

    const [labProducts, prodProducts] = await Promise.all([
      this.labApiService.getAllProducts([storeCode], limit),
      this.prodApiService.getAllProducts([storeCode], limit)
    ]);

    const labSkus = new Set(labProducts.map(p => p.sku));
    const prodSkus = new Set(prodProducts.map(p => p.sku));
    const commonSkus = Array.from(labSkus).filter(sku => prodSkus.has(sku));

    return {
      commonSkus,
      labTotal: labProducts.length,
      prodTotal: prodProducts.length,
      commonCount: commonSkus.length
    };
  }

  /**
   * Export comparison results to detailed report
   */
  generateDetailedReport(
    comparisons: ProductComparison[],
    summary: ComparisonSummary,
    stores: Store[]
  ): string {
    const lines: string[] = [];
    
    lines.push('='.repeat(80));
    lines.push('ALLSTAR PRODUCT COMPARISON REPORT - LAB vs PROD');
    lines.push('='.repeat(80));
    lines.push(`Generated: ${new Date().toLocaleString()}`);
    lines.push('');

    // Summary
    lines.push('SUMMARY:');
    lines.push(`- Total stores in Spain: ${summary.totalStores}`);
    lines.push(`- Stores with products analyzed: ${summary.storesWithProducts}`);
    lines.push(`- Common products compared: ${summary.totalCommonProducts}`);
    lines.push(`- Products with discrepancies: ${summary.productsWithDiscrepancies}`);
    lines.push(`- Discrepancy rate: ${summary.discrepancyRate.toFixed(2)}%`);
    lines.push('');

    // Store list
    lines.push('STORES ANALYZED:');
    const analyzedStores = new Set(comparisons.map(c => c.storeCode));
    stores.filter(s => analyzedStores.has(s.storeCode)).forEach(store => {
      const storeComparisons = comparisons.filter(c => c.storeCode === store.storeCode);
      const storeDiscrepancies = storeComparisons.filter(c => c.hasDiscrepancy).length;
      lines.push(`- ${store.name} (${store.storeCode}) - ${store.city}`);
      lines.push(`  Products compared: ${storeComparisons.length}, Discrepancies: ${storeDiscrepancies}`);
    });
    lines.push('');

    // Top discrepancies
    if (summary.topDiscrepancies.length > 0) {
      lines.push('TOP DISCREPANCIES:');
      summary.topDiscrepancies.forEach((comparison, index) => {
        lines.push(`${index + 1}. SKU ${comparison.sku} - ${comparison.storeName} (${comparison.storeCode})`);
        lines.push(`   Product: ${comparison.labProduct?.name || 'Unknown'}`);
        comparison.discrepancies.forEach(disc => {
          lines.push(`   - ${disc}`);
        });
        lines.push('');
      });
    }

    // Detailed comparison list
    lines.push('DETAILED COMPARISONS:');
    comparisons.forEach(comparison => {
      lines.push(`SKU ${comparison.sku} - ${comparison.storeName} (${comparison.storeCode})`);
      if (comparison.hasDiscrepancy) {
        lines.push(`  ❌ DISCREPANCIES FOUND:`);
        comparison.discrepancies.forEach(disc => {
          lines.push(`     - ${disc}`);
        });
      } else {
        lines.push(`  ✅ No discrepancies found`);
      }
      lines.push('');
    });

    return lines.join('\n');
  }
}