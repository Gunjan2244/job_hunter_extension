// src/adapters/adapter-registry.ts

import { BaseAdapter } from './base-adapter';
import { LinkedInAdapter } from './linkedin-adapter';
import { NaukriAdapter } from './naukri-adapter';
import { IndeedAdapter } from './indeed-adapter';

export class AdapterRegistry {
  private adapters: Map<string, BaseAdapter> = new Map();

  constructor() {
    this.registerDefaultAdapters();
  }

  private registerDefaultAdapters(): void {
    this.register(new LinkedInAdapter());
    this.register(new NaukriAdapter());
    this.register(new IndeedAdapter());
  }

  register(adapter: BaseAdapter): void {
    this.adapters.set(adapter.domain, adapter);
    console.log(`[AdapterRegistry] Registered adapter for ${adapter.siteName}`);
  }

  getAdapter(url: string): BaseAdapter | null {
    try {
      const domain = new URL(url).hostname;
      
      // Try exact match first
      for (const [adapterDomain, adapter] of this.adapters.entries()) {
        if (domain.includes(adapterDomain)) {
          console.log(`[AdapterRegistry] Found adapter: ${adapter.siteName}`);
          return adapter;
        }
      }
      
      console.log(`[AdapterRegistry] No specific adapter found for ${domain}`);
      return null;
    } catch (error) {
      console.error('[AdapterRegistry] Error parsing URL:', error);
      return null;
    }
  }

  getCurrentAdapter(): BaseAdapter | null {
    return this.getAdapter(window.location.href);
  }

  getSupportedSites(): string[] {
    return Array.from(this.adapters.values()).map(adapter => adapter.siteName);
  }

  isSupported(url: string): boolean {
    return this.getAdapter(url) !== null;
  }
}

// Singleton instance
export const adapterRegistry = new AdapterRegistry();
