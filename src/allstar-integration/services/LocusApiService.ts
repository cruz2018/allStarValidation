import { APIRequestContext, request } from '@playwright/test';

export interface Store {
  id: string;
  name: string;
  address: string;
  city: string;
  postalCode: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  openToCustomer: boolean;
  storeCode: string;
}

export interface LocusApiResponse {
  features: Array<{
    properties: {
      id: string;
      name: string;
      address: string;
      city: string;
      postalCode: string;
      openToCustomer: boolean;
      [key: string]: any;
    };
    geometry: {
      coordinates: [number, number]; // [longitude, latitude]
    };
  }>;
}


export class LocusApiService {
  private apiContext: APIRequestContext | null = null;
  private readonly baseUrl = 'https://ccdp.api.devportal.adeo.cloud';
  private readonly apiKey: string;

  constructor() {
    this.apiKey = process.env.LOCUS_API_KEY || '';
    if (!this.apiKey) {
      throw new Error('LOCUS_API_KEY environment variable is required');
    }
  }

  /**
   * Initialize API context
   */
  async initialize(): Promise<void> {
    try {
      console.log(`🔗 [LOCUS] Initializing Locus API context...`);
      
      this.apiContext = await request.newContext({
        baseURL: this.baseUrl,
        extraHTTPHeaders: {
          'X-Gateway-APIKey': this.apiKey,
          'Content-Type': 'application/json',
          'User-Agent': 'AllStar-QA-Automation/1.0.0',
        },
        timeout: 30000,
      });

      console.log(`✅ [LOCUS] Locus API context initialized`);
    } catch (error) {
      console.error(`❌ [LOCUS] Failed to initialize API context:`, error);
      throw error;
    }
  }

  /**
   * Dispose API context
   */
  async dispose(): Promise<void> {
    try {
      if (this.apiContext) {
        await this.apiContext.dispose();
        this.apiContext = null;
        console.log(`🔌 [LOCUS] API context disposed`);
      }
    } catch (error) {
      console.error(`❌ [LOCUS] Error disposing API context:`, error);
    }
  }

  /**
   * Get all stores in Spain that are open to customers
   */
  async getAllStoresInSpain(): Promise<Store[]> {
    await this.ensureInitialized();

    try {
      console.log(`🏪 [LOCUS] Fetching all stores in Spain...`);

      const url = '/api-locus/v1/countries/ES/companies/Leroy%20Merlin/poitypes/Magasin/pois?openToCustomer=true';
      console.log(`🌐 [LOCUS] Requesting URL: ${url}`);
      
      const response = await this.apiContext!.get(url);
      console.log(`📡 [LOCUS] Response status: ${response.status()} ${response.statusText()}`);
      
      if (!response.ok()) {
        const errorText = await response.text();
        console.log(`❌ [LOCUS] Error response body:`, errorText);
        throw new Error(`Failed to fetch stores: ${response.status()} ${response.statusText()} - ${errorText}`);
      }

      const responseText = await response.text();
      console.log(`📄 [LOCUS] Raw response (first 500 chars):`, responseText.substring(0, 500));
      
      let data: LocusApiResponse;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.log(`❌ [LOCUS] JSON parse error:`, parseError);
        throw new Error(`Invalid JSON response: ${parseError}`);
      }
      
      // Validate the response structure
      // The API can return either GeoJSON format with 'features' or direct array of stores
      let storeData: any[];
      
      if (Array.isArray(data)) {
        // Direct array of store objects
        console.log(`🏪 [LOCUS] Found ${data.length} total stores in direct array response`);
        storeData = data;
      } else if (data && data.features && Array.isArray(data.features)) {
        // GeoJSON format with features
        console.log(`🏪 [LOCUS] Found ${data.features.length} total stores in GeoJSON response`);
        storeData = data.features;
      } else {
        console.log('❌ [LOCUS] Invalid response structure:', data);
        throw new Error('Invalid API response: expected array of stores or GeoJSON with features');
      }
      
      // Transform the response to our Store interface
      const stores: Store[] = storeData
        .filter(item => {
          // Handle both direct store objects and GeoJSON features
          const storeObj = item.properties || item;
          return storeObj.openToCustomer || storeObj.status?.visibility;
        })
        .map(item => {
          // Handle both direct store objects and GeoJSON features
          const storeObj = item.properties || item;
          const geometry = item.geometry;
          
          return {
            id: storeObj.internalId || storeObj.id || storeObj.poiId,
            name: storeObj.denomination?.name || storeObj.name,
            address: storeObj.address?.addressLine2 || storeObj.address?.addressLine4 || storeObj.address,
            city: storeObj.address?.city || storeObj.city,
            postalCode: storeObj.address?.zipCode || storeObj.postalCode,
            coordinates: {
              latitude: geometry?.coordinates?.[1] || storeObj.address?.coordinates?.latitude || 0,
              longitude: geometry?.coordinates?.[0] || storeObj.address?.coordinates?.longitude || 0
            },
            openToCustomer: storeObj.openToCustomer || storeObj.status?.visibility || true,
            storeCode: this.extractStoreCode(
              storeObj.internalId || storeObj.id || storeObj.poiId, 
              storeObj.denomination?.name || storeObj.name
            )
          };
        });

      console.log(`✅ [LOCUS] Retrieved ${stores.length} stores in Spain`);
      
      // Log some examples
      if (stores.length > 0) {
        console.log(`📍 [LOCUS] Sample stores:`);
        stores.slice(0, 5).forEach(store => {
          console.log(`   - ${store.name} (${store.storeCode}) - ${store.city}`);
        });
        if (stores.length > 5) {
          console.log(`   ... and ${stores.length - 5} more stores`);
        }
      }

      return stores;
    } catch (error) {
      console.error(`❌ [LOCUS] Error fetching stores:`, error);
      
      // Log additional context for debugging
      if (error instanceof Error) {
        console.error(`❌ [LOCUS] Error details:`, {
          message: error.message,
          stack: error.stack?.split('\n').slice(0, 3).join('\n'), // First 3 lines of stack
          name: error.name
        });
      }
      
      // Re-throw with more context
      throw new Error(`Locus API error: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Extract store code from store ID or name
   * This tries to find a 3-digit store code like "002", "045", etc.
   */
  private extractStoreCode(id: any, name: string): string {
    // Convert id to string if it's a number
    const idStr = String(id || '');
    
    // Try to extract 3-digit code from ID (handle numbers like 41127 -> should find pattern)
    const idMatch = idStr.match(/(\d{3})/);
    if (idMatch) {
      // For numbers like 41127, try to extract a meaningful 3-digit code
      if (idStr.length > 3) {
        // Look for patterns like last 3 digits or specific patterns
        const lastThree = idStr.slice(-3);
        if (lastThree.match(/^\d{3}$/)) {
          return lastThree.padStart(3, '0');
        }
      }
      return idMatch[1].padStart(3, '0');
    }

    // Try to extract 3-digit code from name
    if (name) {
      const nameMatch = name.match(/(\d{3})/);
      if (nameMatch) {
        return nameMatch[1].padStart(3, '0');
      }
    }

    // Fallback: use the ID or generate a code from name
    if (idStr.length >= 3 && idStr.match(/^\d+$/)) {
      // If it's a pure number, use last 3 digits
      return idStr.slice(-3).padStart(3, '0');
    }
    
    // Last resort: use first 3 characters of name or 'UNK'
    return name ? name.substring(0, 3).toUpperCase() : 'UNK';
  }

  /**
   * Test API connectivity
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.ensureInitialized();
      
      console.log(`🔍 [LOCUS] Testing API connection...`);
      
      const response = await this.apiContext!.get('/api-locus/v1/countries/ES/companies/Leroy%20Merlin/poitypes/Magasin/pois?openToCustomer=true');
      
      if (response.ok()) {
        console.log(`✅ [LOCUS] API connection test successful`);
        return true;
      } else {
        console.warn(`⚠️ [LOCUS] API connection test failed with status: ${response.status()}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [LOCUS] API connection test failed:`, error);
      return false;
    }
  }

  /**
   * Ensure API context is initialized
   */
  private async ensureInitialized(): Promise<void> {
    if (!this.apiContext) {
      await this.initialize();
    }
  }

  /**
   * Get stores by specific store codes
   */
  async getStoresByCodes(storeCodes: string[]): Promise<Store[]> {
    const allStores = await this.getAllStoresInSpain();
    
    return allStores.filter(store => 
      storeCodes.some(code => 
        store.storeCode === code || 
        store.id.includes(code) || 
        store.name.includes(code)
      )
    );
  }
}