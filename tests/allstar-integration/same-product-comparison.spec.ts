// New TC05 test for same-product comparison
import { test, expect } from '@playwright/test';
import { LocusApiService } from '../../src/allstar-integration/services/LocusApiService';
import { ProductComparisonService } from '../../src/allstar-integration/services/ProductComparisonService';
import { AllStarApiService } from '../../src/allstar-integration/services/AllStarApiService';
import { ConfigService } from '../../src/allstar-integration/utils/ConfigService';

test('TC05-NEW - Compare Same Products (Same SKU) Between LAB vs PROD', { tag: ['@comparison', '@same-product'] }, async () => {
    console.log('🔍 Comparing SAME products (same SKU) between LAB vs PROD across all stores...');

    try {
        // Initialize configuration
        const configService = new ConfigService();
        const config = configService.getConfig();

        // Initialize AllStar API services
        const labApiService = new AllStarApiService('LAB');
        const prodApiService = new AllStarApiService('PROD');

        // Initialize Locus API service
        const locusService = new LocusApiService();

        // Initialize comparison service
        const comparisonService = new ProductComparisonService(labApiService, prodApiService, locusService);

        console.log('🏪 Getting all stores in Spain...');
        await locusService.initialize();
        const stores = await locusService.getAllStoresInSpain();

        console.log(`📍 Found ${stores.length} stores in Spain`);
        console.log('📋 Sample stores:');
        stores.slice(0, 5).forEach((store) => {
            console.log(`   - ${store.name} (${store.storeCode}) - ${store.city}`);
        });
        if (stores.length > 5) {
            console.log(`   ... and ${stores.length - 5} more stores`);
        }

        console.log('🔍 Starting same-product comparison across stores...');
        const comparisonResults = await comparisonService.compareProductsAcrossAllStores(50);

        // Display results
        console.log('📊 SAME-PRODUCT COMPARISON RESULTS:');
        console.log('='.repeat(60));
        console.log(`🏪 Total stores in Spain: ${comparisonResults.summary.totalStores}`);
        console.log(`📦 Stores with products analyzed: ${comparisonResults.summary.storesWithProducts}`);
        console.log(`🔗 Same products found in both LAB & PROD: ${comparisonResults.summary.totalCommonProducts}`);
        console.log(`⚠️  Products with discrepancies: ${comparisonResults.summary.productsWithDiscrepancies}`);
        console.log(`📈 Discrepancy rate: ${comparisonResults.summary.discrepancyRate.toFixed(2)}%`);

        if (comparisonResults.summary.topDiscrepancies.length > 0) {
            console.log('\n🚨 TOP DISCREPANCIES (Same SKU, Different Data):');
            comparisonResults.summary.topDiscrepancies.slice(0, 3).forEach((comparison, index) => {
                console.log(`${index + 1}. SKU ${comparison.sku} - ${comparison.storeName} (${comparison.storeCode})`);
                console.log(`   Product: ${comparison.labProduct?.name || 'Unknown'}`);
                comparison.discrepancies.forEach((disc) => {
                    console.log(`   ❌ ${disc}`);
                });
            });
        }

        // Show examples of successful same-product comparisons
        const matchingProducts = comparisonResults.comparisons.filter((c) => !c.hasDiscrepancy);
        if (matchingProducts.length > 0) {
            console.log('\n✅ EXAMPLES OF MATCHING PRODUCTS (Same SKU, Same Data):');
            matchingProducts.slice(0, 3).forEach((comparison, index) => {
                console.log(`${index + 1}. SKU ${comparison.sku} - ${comparison.storeName} (${comparison.storeCode})`);
                console.log(`   Product: ${comparison.labProduct?.name || 'Unknown'}`);
                console.log(`   LAB Price: ${comparison.labProduct?.price}€, PROD Price: ${comparison.prodProduct?.price}€`);
                console.log(`   Status: IDENTICAL between environments ✅`);
            });
        }

        // Generate and save detailed report
        const detailedReport = comparisonService.generateDetailedReport(comparisonResults.comparisons, comparisonResults.summary, comparisonResults.stores);

        // Save report to file
        const fs = await import('fs');
        const path = await import('path');
        const reportPath = path.join(process.cwd(), 'same-product-comparison-report.txt');
        fs.writeFileSync(reportPath, detailedReport);
        console.log(`\n📄 Detailed report saved to: ${reportPath}`);

        // Cleanup
        await locusService.dispose();
        await labApiService.dispose();
        await prodApiService.dispose();

        console.log('='.repeat(60));
        console.log('✅ TC05-NEW Same-product comparison completed');

        // Assertions
        expect(comparisonResults.summary.totalStores, 'Should find stores in Spain').toBeGreaterThan(0);
        expect(comparisonResults.summary.storesWithProducts, 'Some stores should have products').toBeGreaterThan(0);

        if (comparisonResults.summary.totalCommonProducts > 0) {
            console.log('🎯 SUCCESS: Found common products to compare between LAB and PROD');
            console.log(`   This addresses Sergio's concern about comparing different SKUs`);
            console.log(`   Now we compare the SAME product (same SKU) between environments`);
        } else {
            console.log('⚠️ No common products found - may need to adjust store selection or API parameters');
        }
    } catch (error) {
        console.error('❌ TC05-NEW Same-product comparison failed:', error);
        throw error;
    }
});
