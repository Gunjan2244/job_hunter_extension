// src/adapters/indeed-adapter.ts

import { BaseAdapter, JobListing, FormField, AdapterCapabilities } from './base-adapter';

export class IndeedAdapter extends BaseAdapter {
  readonly siteName = 'Indeed';
  readonly domain = 'indeed.com';
  readonly capabilities: AdapterCapabilities = {
    canDetectJobs: true,
    canExtractDetails: true,
    canAutoFill: true,
    canSubmit: true
  };

  detectJobListings(): JobListing[] {
    const jobs: JobListing[] = [];
    const jobCards = document.querySelectorAll('.job_seen_beacon, .jobsearch-ResultsList > li');
    
    jobCards.forEach((card) => {
      const titleEl = card.querySelector('h2.jobTitle a, .jobTitle');
      const companyEl = card.querySelector('.companyName, [data-testid="company-name"]');
      const locationEl = card.querySelector('.companyLocation, [data-testid="text-location"]');
      const salaryEl = card.querySelector('.salary-snippet, .salaryOnly');
      const linkEl = titleEl?.querySelector('a') || card.querySelector('a[data-jk]');

      if (titleEl && companyEl) {
        jobs.push({
          id: (linkEl as HTMLAnchorElement)?.getAttribute('data-jk') || '',
          title: titleEl.textContent?.trim() || '',
          company: companyEl.textContent?.trim() || '',
          location: locationEl?.textContent?.trim() || '',
          salary: salaryEl?.textContent?.trim(),
          url: (linkEl as HTMLAnchorElement)?.href || window.location.href
        });
      }
    });

    return jobs;
  }

  extractJobDetails(): JobListing | null {
    const titleEl = document.querySelector('.jobsearch-JobInfoHeader-title, h1[class*="jobTitle"]');
    const companyEl = document.querySelector('[data-company-name], .css-1cxc9zk, .icl-u-lg-mr--sm');
    const locationEl = document.querySelector('[data-testid="job-location"], .css-6z8o9s');
    const salaryEl = document.querySelector('.css-2iqe2o, #salaryInfoAndJobType');
    const descriptionEl = document.querySelector('#jobDescriptionText, .jobsearch-jobDescriptionText');

    if (!titleEl) return null;

    return {
      id: this.extractJobIdFromUrl(window.location.href),
      title: titleEl.textContent?.trim() || '',
      company: companyEl?.textContent?.trim() || '',
      location: locationEl?.textContent?.trim() || '',
      salary: salaryEl?.textContent?.trim(),
      url: window.location.href,
      description: descriptionEl?.textContent?.trim() || ''
    };
  }

  detectApplicationForm(): HTMLFormElement | null {
    // Indeed application form
    const form = document.querySelector('form[id*="apply"], form[class*="apply-form"]');
    if (form) return form as HTMLFormElement;

    // IAAPPLY form (Indeed's application system)
    const iaForm = document.querySelector('#ia-container form');
    if (iaForm) return iaForm as HTMLFormElement;

    return null;
  }

  extractFormFields(form: HTMLFormElement): FormField[] {
    const fields: FormField[] = [];
    const inputs = form.querySelectorAll('input:not([type="hidden"]):not([type="submit"]), select, textarea');

    inputs.forEach((input) => {
      const element = input as HTMLInputElement;
      const label = this.findLabel(element);
      
      fields.push({
        selector: this.buildSelector(element),
        label: label || element.name || element.id || '',
        type: element.type || element.tagName.toLowerCase(),
        required: element.required || element.getAttribute('aria-required') === 'true',
        value: element.value
      });
    });

    return fields;
  }

  mapFieldToUserData(field: FormField): string | null {
    const label = field.label.toLowerCase();
    const name = field.selector.toLowerCase();

    const mappings: Record<string, string> = {
      'first name': 'firstName',
      'last name': 'lastName',
      'full name': 'fullName',
      'email': 'email',
      'phone': 'phone',
      'city': 'city',
      'state': 'state',
      'zip': 'pincode',
      'postal code': 'pincode',
      'resume': 'resume',
      'cover letter': 'coverLetter',
      'linkedin': 'linkedinUrl',
      'website': 'portfolioUrl',
      'years of experience': 'experience',
      'desired salary': 'expectedSalary',
      'when can you start': 'noticePeriod',
      'are you authorized to work': 'workAuthorization',
      'will you require sponsorship': 'requireSponsorship'
    };

    for (const [key, value] of Object.entries(mappings)) {
      if (label.includes(key) || name.includes(key)) {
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
        await this.selectDropdown(element as HTMLSelectElement, value);
        break;

      case 'radio':
        await this.selectRadio(field.selector, value);
        break;

      case 'checkbox':
        if (element.checked !== (value === 'true')) {
          await this.clickElement(element);
        }
        break;

      case 'textarea':
        await this.typeText(element, value);
        break;
    }
  }

  async clickApplyButton(): Promise<void> {
    // Indeed apply button variations
    const applySelectors = [
      '#indeedApplyButton',
      'button[id*="apply"]',
      'button[title="Apply now"]',
      '.indeed-apply-button',
      'button:contains("Apply")',
      '#ia-IndeedApplyButton'
    ];

    for (const selector of applySelectors) {
      const btn = document.querySelector(selector);
      if (btn && !(btn as HTMLButtonElement).disabled) {
        await this.clickElement(btn as HTMLElement);
        await this.delay(1000);
        return;
      }
    }

    // Find by text
    const buttons = document.querySelectorAll('button, a[role="button"]');
    for (const btn of buttons) {
      const text = btn.textContent?.toLowerCase() || '';
      if (text.includes('apply') && !text.includes('save')) {
        await this.clickElement(btn as HTMLElement);
        return;
      }
    }
  }

  isApplicationSubmitted(): boolean {
    // Success indicators
    const successMessages = [
      'Application sent',
      'You\'ve applied',
      'Application submitted',
      'Your application has been submitted',
      'successfully applied'
    ];

    const bodyText = document.body.textContent?.toLowerCase() || '';
    
    return successMessages.some(msg => 
      bodyText.includes(msg.toLowerCase())
    ) || document.querySelector('.ia-BasePage-heading:contains("Application sent")') !== null;
  }

  // Helper methods
  private extractJobIdFromUrl(url: string): string {
    const match = url.match(/jk=([a-zA-Z0-9]+)/);
    return match ? match[1] : '';
  }

  private findLabel(element: HTMLInputElement): string | null {
    // Check for label[for]
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) return label.textContent?.trim() || null;
    }

    // Check parent label
    const parentLabel = element.closest('label');
    if (parentLabel) {
      const clone = parentLabel.cloneNode(true) as HTMLElement;
      // Remove input from clone to get only label text
      const input = clone.querySelector('input');
      if (input) input.remove();
      return clone.textContent?.trim() || null;
    }

    // Check aria-label
    const ariaLabel = element.getAttribute('aria-label');
    if (ariaLabel) return ariaLabel;

    // Check placeholder
    if (element.placeholder) return element.placeholder;

    // Check previous label sibling
    let prev = element.previousElementSibling;
    while (prev) {
      if (prev.tagName === 'LABEL') {
        return prev.textContent?.trim() || null;
      }
      prev = prev.previousElementSibling;
    }

    return null;
  }

  private buildSelector(element: HTMLElement): string {
    if (element.id) return `#${element.id}`;
    if (element.name) return `[name="${element.name}"]`;

    const path: string[] = [];
    let current: HTMLElement | null = element;
    let depth = 0;

    while (current && depth < 5) {
      let selector = current.tagName.toLowerCase();
      
      if (current.className) {
        const mainClass = Array.from(current.classList)[0];
        if (mainClass) selector += `.${mainClass}`;
      }
      
      path.unshift(selector);
      
      if (current.id) {
        path[0] = `#${current.id}`;
        break;
      }
      
      current = current.parentElement;
      depth++;
    }

    return path.join(' > ');
  }

  private async selectDropdown(select: HTMLSelectElement, value: string): Promise<void> {
    let option = Array.from(select.options).find(opt => 
      opt.value === value || 
      opt.text.toLowerCase() === value.toLowerCase() ||
      opt.text.toLowerCase().includes(value.toLowerCase())
    );

    if (option) {
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      select.dispatchEvent(new Event('blur'));
    }
  }

  private async selectRadio(selector: string, value: string): Promise<void> {
    const radios = document.querySelectorAll(selector) as NodeListOf<HTMLInputElement>;
    
    for (const radio of radios) {
      const label = this.findLabel(radio);
      if (radio.value === value || label?.toLowerCase().includes(value.toLowerCase())) {
        await this.clickElement(radio);
        break;
      }
    }
  }
}
