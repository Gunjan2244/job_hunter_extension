// src/content/content-main.ts

import { adapterRegistry } from '../adapters/adapter-registry';
import { PatternMatchers } from '../rpa/pattern-matchers';

class JobHunterContent {
  private currentAdapter = adapterRegistry.getCurrentAdapter();
  private isProcessing = false;

  constructor() {
    this.init();
  }

  private init(): void {
    console.log('[JobHunter] Content script initialized');
    
    if (this.currentAdapter) {
      console.log(`[JobHunter] Using ${this.currentAdapter.siteName} adapter`);
      this.setupObservers();
      this.detectJobsOnLoad();
    } else {
      console.log('[JobHunter] No specific adapter for this site');
    }

    // Listen for messages from background/popup
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sendResponse);
      return true; // Keep channel open for async response
    });
  }

  private setupObservers(): void {
    // Observe for form appearance
    const observer = new MutationObserver((mutations) => {
      if (this.isProcessing) return;

      for (const mutation of mutations) {
        if (mutation.addedNodes.length > 0) {
          // Check for application form
          const form = this.currentAdapter?.detectApplicationForm();
          if (form) {
            console.log('[JobHunter] Application form detected');
            this.notifyBackend({ type: 'form_detected', form: this.serializeForm(form) });
          }

          // Check for OTP input
          const otpElement = this.currentAdapter?.detectOTP();
          if (otpElement) {
            console.log('[JobHunter] OTP field detected');
            this.notifyBackend({ type: 'otp_detected' });
          }

          // Check for CAPTCHA
          const captchaElement = this.currentAdapter?.detectCAPTCHA();
          if (captchaElement) {
            console.log('[JobHunter] CAPTCHA detected');
            this.notifyBackend({ type: 'captcha_detected' });
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  private detectJobsOnLoad(): void {
    // Wait for page to be fully loaded
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.scanForJobs());
    } else {
      this.scanForJobs();
    }
  }

  private scanForJobs(): void {
    if (!this.currentAdapter?.capabilities.canDetectJobs) return;

    const jobs = this.currentAdapter.detectJobListings();
    
    if (jobs.length > 0) {
      console.log(`[JobHunter] Found ${jobs.length} job listings`);
      
      // Update extension badge
      chrome.runtime.sendMessage({
        type: 'update_badge',
        count: jobs.length
      });

      // Send to backend for analysis
      this.notifyBackend({
        type: 'jobs_detected',
        jobs
      });
    }
  }

  private async handleMessage(message: any, sendResponse: (response: any) => void): Promise<void> {
    console.log('[JobHunter] Received message:', message.type);

    try {
      switch (message.type) {
        case 'extract_job_details':
          const details = this.currentAdapter?.extractJobDetails();
          sendResponse({ success: true, data: details });
          break;

        case 'start_application':
          await this.startApplication(message.data);
          sendResponse({ success: true });
          break;

        case 'fill_form':
          await this.fillForm(message.fields);
          sendResponse({ success: true });
          break;

        case 'click_apply':
          await this.currentAdapter?.clickApplyButton();
          sendResponse({ success: true });
          break;

        case 'check_submission':
          const isSubmitted = this.currentAdapter?.isApplicationSubmitted();
          sendResponse({ success: true, submitted: isSubmitted });
          break;

        case 'ping':
          sendResponse({ success: true, adapter: this.currentAdapter?.siteName });
          break;

        default:
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      console.error('[JobHunter] Error handling message:', error);
      sendResponse({ success: false, error: (error as Error).message });
    }
  }

  private async startApplication(userData: any): Promise<void> {
    if (!this.currentAdapter) {
      throw new Error('No adapter available for this site');
    }

    this.isProcessing = true;

    try {
      console.log('[JobHunter] Starting application process');

      // Step 1: Click apply button
      await this.currentAdapter.clickApplyButton();
      await this.delay(2000);

      // Step 2: Wait for form to appear
      const form = await this.waitForForm();
      if (!form) {
        throw new Error('Application form not found');
      }

      // Step 3: Extract form fields
      const formFields = this.currentAdapter.extractFormFields(form);
      console.log(`[JobHunter] Extracted ${formFields.length} form fields`);

      // Step 4: RPA Pattern Matching (no AI needed)
      const mappedFields: any[] = [];
      const unmappedFields: any[] = [];

      for (const field of formFields) {
        // Try adapter-specific mapping first
        let dataKey = this.currentAdapter.mapFieldToUserData(field);

        // Try RPA pattern matching if adapter didn't map
        if (!dataKey) {
          dataKey = PatternMatchers.matchFieldType(
            field.label,
            field.selector,
            field.selector
          );
        }

        if (dataKey && userData[dataKey]) {
          // Format value according to field type
          let value = userData[dataKey];
          if (dataKey) {
            value = PatternMatchers.formatValue(dataKey, value);
          }

          mappedFields.push({
            ...field,
            dataKey,
            value,
            confidence: PatternMatchers.getConfidence(dataKey, field.label, field.selector)
          });

          console.log(`[RPA] ✅ Mapped ${field.label} → ${dataKey} (NO AI)`);
        } else {
          unmappedFields.push(field);
          console.log(`[RPA] ❓ Unknown field: ${field.label}`);
        }
      }

      const rpaSuccessRate = (mappedFields.length / formFields.length) * 100;
      console.log(`[RPA] Success rate: ${rpaSuccessRate.toFixed(0)}% (${mappedFields.length}/${formFields.length})`);

      // Step 5: Fill mapped fields (RPA - no AI)
      for (const field of mappedFields) {
        await this.currentAdapter.fillField(field, field.value);
        await this.delay(200 + Math.random() * 300);
      }

      // Step 6: Request AI help for unmapped fields (if any)
      if (unmappedFields.length > 0) {
        console.log(`[AI] Requesting AI help for ${unmappedFields.length} unmapped fields`);
        this.notifyBackend({
          type: 'ai_help_needed',
          fields: unmappedFields,
          userData
        });
      }

      // Step 7: Check for OTP/CAPTCHA
      if (this.currentAdapter.detectOTP()) {
        console.log('[JobHunter] OTP required - pausing');
        this.notifyBackend({ type: 'otp_required' });
        return; // Wait for user input
      }

      if (this.currentAdapter.detectCAPTCHA()) {
        console.log('[JobHunter] CAPTCHA required - pausing');
        this.notifyBackend({ type: 'captcha_required' });
        return; // Wait for user to solve
      }

      // Step 8: Submit if no human input needed
      if (unmappedFields.length === 0) {
        console.log('[JobHunter] All fields filled, ready to submit');
        this.notifyBackend({ type: 'ready_to_submit' });
      }

    } catch (error) {
      console.error('[JobHunter] Application error:', error);
      this.notifyBackend({
        type: 'application_error',
        error: (error as Error).message
      });
    } finally {
      this.isProcessing = false;
    }
  }

  private async fillForm(fields: any[]): Promise<void> {
    if (!this.currentAdapter) return;

    for (const field of fields) {
      try {
        await this.currentAdapter.fillField(field, field.value);
        await this.delay(200 + Math.random() * 300);
      } catch (error) {
        console.error(`[JobHunter] Error filling field ${field.label}:`, error);
      }
    }
  }

  private async waitForForm(timeout: number = 10000): Promise<HTMLFormElement | null> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const form = this.currentAdapter?.detectApplicationForm();
      if (form) return form;

      await this.delay(500);
    }

    return null;
  }

  private serializeForm(form: HTMLFormElement): any {
    const fields = this.currentAdapter?.extractFormFields(form) || [];
    
    return {
      action: form.action,
      method: form.method,
      fieldCount: fields.length,
      fields: fields.map(f => ({
        label: f.label,
        type: f.type,
        required: f.required
      }))
    };
  }

  private notifyBackend(data: any): void {
    chrome.runtime.sendMessage({
      type: 'to_backend',
      data
    });
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Initialize
new JobHunterContent();

console.log('[JobHunter] Content script loaded');
