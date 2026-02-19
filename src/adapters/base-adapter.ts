// src/adapters/base-adapter.ts

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  url: string;
  postedDate?: string;
  salary?: string;
  description?: string;
}

export interface FormField {
  selector: string;
  label: string;
  type: string;
  required: boolean;
  value?: string;
}

export interface AdapterCapabilities {
  canDetectJobs: boolean;
  canExtractDetails: boolean;
  canAutoFill: boolean;
  canSubmit: boolean;
}

export abstract class BaseAdapter {
  abstract readonly siteName: string;
  abstract readonly domain: string;
  abstract readonly capabilities: AdapterCapabilities;

  /**
   * Detect if current page has job listings
   */
  abstract detectJobListings(): JobListing[];

  /**
   * Extract detailed job information
   */
  abstract extractJobDetails(): JobListing | null;

  /**
   * Detect application form on page
   */
  abstract detectApplicationForm(): HTMLFormElement | null;

  /**
   * Extract form fields with metadata
   */
  abstract extractFormFields(form: HTMLFormElement): FormField[];

  /**
   * Site-specific field mapping
   */
  abstract mapFieldToUserData(field: FormField): string | null;

  /**
   * Fill a specific field with value
   */
  abstract fillField(field: FormField, value: string): Promise<void>;

  /**
   * Click the apply button
   */
  abstract clickApplyButton(): Promise<void>;

  /**
   * Check if on application submitted page
   */
  abstract isApplicationSubmitted(): boolean;

  /**
   * Detect OTP/CAPTCHA requirements
   */
  detectOTP(): HTMLElement | null {
    const otpSelectors = [
      'input[name*="otp"]',
      'input[placeholder*="OTP"]',
      'input[placeholder*="verification"]',
      '.otp-input',
      '#otp'
    ];

    for (const selector of otpSelectors) {
      const element = document.querySelector(selector);
      if (element) return element as HTMLElement;
    }

    return null;
  }

  detectCAPTCHA(): HTMLElement | null {
    const captchaSelectors = [
      '.g-recaptcha',
      '.h-captcha',
      'iframe[src*="captcha"]',
      'iframe[src*="recaptcha"]'
    ];

    for (const selector of captchaSelectors) {
      const element = document.querySelector(selector);
      if (element) return element as HTMLElement;
    }

    return null;
  }

  /**
   * Wait for element to appear
   */
  protected waitForElement(
    selector: string,
    timeout: number = 5000
  ): Promise<Element | null> {
    return new Promise((resolve) => {
      const element = document.querySelector(selector);
      if (element) return resolve(element);

      const observer = new MutationObserver(() => {
        const element = document.querySelector(selector);
        if (element) {
          observer.disconnect();
          resolve(element);
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });

      setTimeout(() => {
        observer.disconnect();
        resolve(null);
      }, timeout);
    });
  }

  /**
   * Simulate human-like delay
   */
  protected delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Simulate human-like typing
   */
  protected async typeText(element: HTMLInputElement, text: string): Promise<void> {
    element.focus();
    element.value = '';

    for (const char of text) {
      element.value += char;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      await this.delay(30 + Math.random() * 70);
    }

    element.blur();
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /**
   * Click element with human-like behavior
   */
  protected async clickElement(element: HTMLElement): Promise<void> {
    await this.delay(200 + Math.random() * 300);
    
    // Scroll into view
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await this.delay(300);

    // Hover effect
    element.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await this.delay(100);

    // Click
    element.click();
    
    await this.delay(200);
  }
}
