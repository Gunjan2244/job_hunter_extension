// src/adapters/linkedin-adapter.ts

import { BaseAdapter, JobListing, FormField, AdapterCapabilities } from './base-adapter';

export class LinkedInAdapter extends BaseAdapter {
  readonly siteName = 'LinkedIn';
  readonly domain = 'linkedin.com';
  readonly capabilities: AdapterCapabilities = {
    canDetectJobs: true,
    canExtractDetails: true,
    canAutoFill: true,
    canSubmit: true
  };

  detectJobListings(): JobListing[] {
    const jobs: JobListing[] = [];
    
    // LinkedIn job cards selector
    const jobCards = document.querySelectorAll('.jobs-search-results__list-item, .job-card-container');
    
    jobCards.forEach((card) => {
      const titleEl = card.querySelector('.job-card-list__title, .job-card-container__link');
      const companyEl = card.querySelector('.job-card-container__company-name, .job-card-container__primary-description');
      const locationEl = card.querySelector('.job-card-container__metadata-item, .job-card-container__metadata-wrapper');
      const linkEl = card.querySelector('a[href*="/jobs/view/"]');

      if (titleEl && companyEl && linkEl) {
        jobs.push({
          id: this.extractJobIdFromUrl((linkEl as HTMLAnchorElement).href),
          title: titleEl.textContent?.trim() || '',
          company: companyEl.textContent?.trim() || '',
          location: locationEl?.textContent?.trim() || '',
          url: (linkEl as HTMLAnchorElement).href
        });
      }
    });

    return jobs;
  }

  extractJobDetails(): JobListing | null {
    const titleEl = document.querySelector('.job-details-jobs-unified-top-card__job-title, h1.t-24');
    const companyEl = document.querySelector('.job-details-jobs-unified-top-card__company-name, .jobs-unified-top-card__company-name');
    const locationEl = document.querySelector('.job-details-jobs-unified-top-card__bullet, .jobs-unified-top-card__bullet');
    const descriptionEl = document.querySelector('.jobs-description__content, .jobs-box__html-content');

    if (!titleEl || !companyEl) return null;

    return {
      id: this.extractJobIdFromUrl(window.location.href),
      title: titleEl.textContent?.trim() || '',
      company: companyEl.textContent?.trim() || '',
      location: locationEl?.textContent?.trim() || '',
      url: window.location.href,
      description: descriptionEl?.textContent?.trim() || ''
    };
  }

  detectApplicationForm(): HTMLFormElement | null {
    // LinkedIn Easy Apply modal
    const easyApplyForm = document.querySelector('form[data-job-apply-form-element="true"]');
    if (easyApplyForm) return easyApplyForm as HTMLFormElement;

    // External application
    const externalForm = document.querySelector('.jobs-apply-form');
    if (externalForm) return externalForm as HTMLFormElement;

    return null;
  }

  extractFormFields(form: HTMLFormElement): FormField[] {
    const fields: FormField[] = [];
    const inputs = form.querySelectorAll('input, select, textarea');

    inputs.forEach((input) => {
      const element = input as HTMLInputElement;
      
      // Skip hidden and submit buttons
      if (element.type === 'hidden' || element.type === 'submit') return;

      const label = this.findLabel(element);
      
      fields.push({
        selector: this.buildSelector(element),
        label: label || element.name || element.id || '',
        type: element.type || element.tagName.toLowerCase(),
        required: element.required,
        value: element.value
      });
    });

    return fields;
  }

  mapFieldToUserData(field: FormField): string | null {
    const label = field.label.toLowerCase();

    // LinkedIn-specific field mappings
    const mappings: Record<string, string> = {
      'first name': 'firstName',
      'last name': 'lastName',
      'email': 'email',
      'phone': 'phone',
      'mobile phone number': 'phone',
      'city': 'city',
      'linkedin profile': 'linkedinUrl',
      'resume': 'resume',
      'cover letter': 'coverLetter',
      'years of experience': 'experience',
      'current company': 'currentCompany',
      'current title': 'currentTitle',
      'education': 'education',
      'degree': 'degree',
      'university': 'university',
      'graduation year': 'graduationYear',
      'are you legally authorized': 'workAuthorization',
      'will you now or in the future require sponsorship': 'requireSponsorship',
      'notice period': 'noticePeriod',
      'expected salary': 'expectedSalary',
      'current salary': 'currentSalary'
    };

    for (const [key, value] of Object.entries(mappings)) {
      if (label.includes(key)) {
        return value;
      }
    }

    return null;
  }

  async fillField(field: FormField, value: string): Promise<void> {
    const element = document.querySelector(field.selector) as HTMLInputElement;
    if (!element) return;

    switch (field.type) {
      case 'text':
      case 'email':
      case 'tel':
      case 'number':
        await this.typeText(element, value);
        break;

      case 'select':
        await this.selectOption(element as HTMLSelectElement, value);
        break;

      case 'radio':
        await this.selectRadio(field.selector, value);
        break;

      case 'checkbox':
        await this.toggleCheckbox(element, value === 'true');
        break;

      case 'textarea':
        await this.typeText(element, value);
        break;

      case 'file':
        // File upload handled separately
        console.log('[LinkedIn] File upload detected:', field.label);
        break;
    }
  }

  async clickApplyButton(): Promise<void> {
    // Easy Apply button
    const easyApplyBtn = document.querySelector('button[aria-label*="Easy Apply"], button.jobs-apply-button');
    
    if (easyApplyBtn) {
      await this.clickElement(easyApplyBtn as HTMLElement);
      await this.delay(1000);
      
      // Handle multi-step Easy Apply
      await this.handleEasyApplySteps();
      return;
    }

    // External apply
    const applyBtn = document.querySelector('button.jobs-apply-button, a.jobs-apply-button');
    if (applyBtn) {
      await this.clickElement(applyBtn as HTMLElement);
    }
  }

  private async handleEasyApplySteps(): Promise<void> {
    let attempts = 0;
    const maxAttempts = 10;

    while (attempts < maxAttempts) {
      await this.delay(1000);

      // Check if form is complete
      const submitBtn = document.querySelector('button[aria-label="Submit application"], button[aria-label="Review"]');
      if (submitBtn) {
        console.log('[LinkedIn] Final submit button found');
        await this.clickElement(submitBtn as HTMLElement);
        break;
      }

      // Click Next button
      const nextBtn = document.querySelector('button[aria-label="Continue to next step"], button[aria-label="Next"]');
      if (nextBtn && !(nextBtn as HTMLButtonElement).disabled) {
        console.log('[LinkedIn] Clicking Next button');
        await this.clickElement(nextBtn as HTMLElement);
        attempts++;
      } else {
        // No more next buttons, might be waiting for input
        console.log('[LinkedIn] Waiting for user input or form completion');
        break;
      }
    }
  }

  isApplicationSubmitted(): boolean {
    // Success message
    const successSelectors = [
      '[data-test-modal-id="job-apply-success-modal"]',
      '.artdeco-modal__header:has-text("Application sent")',
      'h2:has-text("Your application was sent")',
      '.jobs-apply-confirmation'
    ];

    return successSelectors.some(selector => {
      const element = document.querySelector(selector);
      return element !== null;
    });
  }

  // Helper methods
  private extractJobIdFromUrl(url: string): string {
    const match = url.match(/jobs\/view\/(\d+)/);
    return match ? match[1] : '';
  }

  private findLabel(element: HTMLInputElement): string | null {
    // Check for associated label
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) return label.textContent?.trim() || null;
    }

    // Check parent label
    const parentLabel = element.closest('label');
    if (parentLabel) return parentLabel.textContent?.trim() || null;

    // Check aria-label
    const ariaLabel = element.getAttribute('aria-label');
    if (ariaLabel) return ariaLabel;

    // Check placeholder
    if (element.placeholder) return element.placeholder;

    // Check previous sibling
    const prevSibling = element.previousElementSibling;
    if (prevSibling?.tagName === 'LABEL') {
      return prevSibling.textContent?.trim() || null;
    }

    return null;
  }

  private buildSelector(element: HTMLElement): string {
    if (element.id) return `#${element.id}`;
    
    if (element.name) return `[name="${element.name}"]`;

    // Build CSS path
    const path: string[] = [];
    let current: HTMLElement | null = element;

    while (current && current.nodeType === Node.ELEMENT_NODE) {
      let selector = current.tagName.toLowerCase();
      
      if (current.className) {
        selector += '.' + Array.from(current.classList).join('.');
      }
      
      path.unshift(selector);
      
      if (current.id) {
        path[0] = `#${current.id}`;
        break;
      }
      
      current = current.parentElement;
    }

    return path.join(' > ');
  }

  private async selectOption(select: HTMLSelectElement, value: string): Promise<void> {
    // Try exact value match
    let option = Array.from(select.options).find(opt => opt.value === value);
    
    // Try text match
    if (!option) {
      option = Array.from(select.options).find(opt => 
        opt.text.toLowerCase().includes(value.toLowerCase())
      );
    }

    if (option) {
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  private async selectRadio(selector: string, value: string): Promise<void> {
    const radios = document.querySelectorAll(selector) as NodeListOf<HTMLInputElement>;
    
    for (const radio of radios) {
      if (radio.value === value || radio.labels?.[0]?.textContent?.trim() === value) {
        await this.clickElement(radio);
        break;
      }
    }
  }

  private async toggleCheckbox(element: HTMLInputElement, checked: boolean): Promise<void> {
    if (element.checked !== checked) {
      await this.clickElement(element);
    }
  }
}
