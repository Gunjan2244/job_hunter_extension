// src/adapters/naukri-adapter.ts

import { BaseAdapter, JobListing, FormField, AdapterCapabilities } from './base-adapter';

export class NaukriAdapter extends BaseAdapter {
  readonly siteName = 'Naukri';
  readonly domain = 'naukri.com';
  readonly capabilities: AdapterCapabilities = {
    canDetectJobs: true,
    canExtractDetails: true,
    canAutoFill: true,
    canSubmit: true
  };

  detectJobListings(): JobListing[] {
    const jobs: JobListing[] = [];
    
    // Naukri job cards
    const jobCards = document.querySelectorAll('.srp-jobtuple-wrapper, article.jobTuple');
    
    jobCards.forEach((card) => {
      const titleEl = card.querySelector('.title, .row1 a');
      const companyEl = card.querySelector('.comp-name, .row2 a');
      const locationEl = card.querySelector('.location, .ellipsis.locWdth');
      const linkEl = card.querySelector('a.title');
      const salaryEl = card.querySelector('.salary, .sal');

      if (titleEl && companyEl) {
        jobs.push({
          id: (linkEl as HTMLAnchorElement)?.href?.split('jid=')[1]?.split('&')[0] || '',
          title: titleEl.textContent?.trim() || '',
          company: companyEl.textContent?.trim() || '',
          location: locationEl?.textContent?.trim() || '',
          url: (linkEl as HTMLAnchorElement)?.href || window.location.href,
          salary: salaryEl?.textContent?.trim()
        });
      }
    });

    return jobs;
  }

  extractJobDetails(): JobListing | null {
    const titleEl = document.querySelector('.jd-header-title, h1.main-2');
    const companyEl = document.querySelector('.jd-header-comp-name, a.comp-name');
    const locationEl = document.querySelector('.jd-location, .location');
    const salaryEl = document.querySelector('.jd-salary, .salary');
    const descriptionEl = document.querySelector('.dang-inner-html, .job-desc');

    if (!titleEl || !companyEl) return null;

    return {
      id: this.extractJobIdFromUrl(window.location.href),
      title: titleEl.textContent?.trim() || '',
      company: companyEl.textContent?.trim() || '',
      location: locationEl?.textContent?.trim() || '',
      salary: salaryEl?.textContent?.trim(),
      url: window.location.href,
      description: descriptionEl?.textContent?.trim() || ''
    };
  }

  detectApplicationForm(): HTMLFormElement | null {
    // Naukri application form
    const forms = document.querySelectorAll('form');
    
    for (const form of forms) {
      if (form.action.includes('apply') || 
          form.classList.contains('apply-form') ||
          form.id.includes('apply')) {
        return form as HTMLFormElement;
      }
    }

    // Check for modal form
    const modalForm = document.querySelector('.modal form, #apply-modal form');
    if (modalForm) return modalForm as HTMLFormElement;

    return null;
  }

  extractFormFields(form: HTMLFormElement): FormField[] {
    const fields: FormField[] = [];
    const inputs = form.querySelectorAll('input, select, textarea');

    inputs.forEach((input) => {
      const element = input as HTMLInputElement;
      
      if (element.type === 'hidden' || element.type === 'submit') return;

      const label = this.findLabel(element);
      
      fields.push({
        selector: this.buildSelector(element),
        label: label || element.name || element.id || '',
        type: element.type || element.tagName.toLowerCase(),
        required: element.required || element.classList.contains('required'),
        value: element.value
      });
    });

    return fields;
  }

  mapFieldToUserData(field: FormField): string | null {
    const label = field.label.toLowerCase();

    // Naukri-specific mappings (includes Hindi terms)
    const mappings: Record<string, string> = {
      'name': 'fullName',
      'नाम': 'fullName',
      'email': 'email',
      'ईमेल': 'email',
      'mobile': 'phone',
      'phone': 'phone',
      'मोबाइल': 'phone',
      'current location': 'city',
      'वर्तमान स्थान': 'city',
      'current city': 'city',
      'total experience': 'experience',
      'कुल अनुभव': 'experience',
      'current ctc': 'currentSalary',
      'expected ctc': 'expectedSalary',
      'वर्तमान ctc': 'currentSalary',
      'अपेक्षित ctc': 'expectedSalary',
      'notice period': 'noticePeriod',
      'नोटिस अवधि': 'noticePeriod',
      'current company': 'currentCompany',
      'current designation': 'currentTitle',
      'resume': 'resume',
      'cv': 'resume',
      'date of birth': 'dob',
      'जन्म तिथि': 'dob',
      'gender': 'gender',
      'लिंग': 'gender',
      'marital status': 'maritalStatus',
      'वैवाहिक स्थिति': 'maritalStatus',
      'languages': 'languages',
      'भाषाएं': 'languages',
      'highest qualification': 'education',
      'उच्चतम योग्यता': 'education',
      'pan card': 'pan',
      'पैन कार्ड': 'pan',
      'aadhaar': 'aadhaar',
      'आधार': 'aadhaar',
      'passport': 'passport',
      'पासपोर्ट': 'passport',
      'linkedin': 'linkedinUrl',
      'portfolio': 'portfolioUrl',
      'github': 'githubUrl'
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
    }
  }

  async clickApplyButton(): Promise<void> {
    // Naukri apply button variations
    const applySelectors = [
      '.btn-apply',
      '#apply-button',
      'button[title="Apply"]',
      'button:has-text("Apply")',
      '.apply-btn',
      '#apply_btn',
      'button.apply'
    ];

    for (const selector of applySelectors) {
      const btn = document.querySelector(selector);
      if (btn) {
        await this.clickElement(btn as HTMLElement);
        await this.delay(1500);
        
        // Handle "Apply with profile" popup
        const applyWithProfileBtn = document.querySelector('button:has-text("Apply with your Naukri profile")');
        if (applyWithProfileBtn) {
          await this.clickElement(applyWithProfileBtn as HTMLElement);
        }
        
        return;
      }
    }

    // Try finding by text content
    const buttons = document.querySelectorAll('button, a.button');
    for (const btn of buttons) {
      const text = btn.textContent?.toLowerCase() || '';
      if (text.includes('apply') || text.includes('आवेदन करें')) {
        await this.clickElement(btn as HTMLElement);
        return;
      }
    }
  }

  isApplicationSubmitted(): boolean {
    // Success indicators
    const successSelectors = [
      '.success-message',
      '#successMsg',
      'div:has-text("Application sent successfully")',
      'div:has-text("आवेदन सफलतापूर्वक भेजा गया")',
      '.application-success',
      '#apply-success'
    ];

    return successSelectors.some(selector => {
      const element = document.querySelector(selector);
      if (element && element.textContent) {
        const text = element.textContent.toLowerCase();
        return text.includes('success') || 
               text.includes('sent') || 
               text.includes('submitted') ||
               text.includes('सफलतापूर्वक');
      }
      return false;
    });
  }

  // Helper methods
  private extractJobIdFromUrl(url: string): string {
    const match = url.match(/jid[=\/](\w+)/);
    return match ? match[1] : '';
  }

  private findLabel(element: HTMLInputElement): string | null {
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) return label.textContent?.trim() || null;
    }

    const parentLabel = element.closest('label');
    if (parentLabel) return parentLabel.textContent?.trim() || null;

    const ariaLabel = element.getAttribute('aria-label');
    if (ariaLabel) return ariaLabel;

    if (element.placeholder) return element.placeholder;

    const prevSibling = element.previousElementSibling;
    if (prevSibling?.tagName === 'LABEL' || prevSibling?.classList.contains('label')) {
      return prevSibling.textContent?.trim() || null;
    }

    return null;
  }

  private buildSelector(element: HTMLElement): string {
    if (element.id) return `#${element.id}`;
    if (element.name) return `[name="${element.name}"]`;

    const path: string[] = [];
    let current: HTMLElement | null = element;

    while (current && current.nodeType === Node.ELEMENT_NODE) {
      let selector = current.tagName.toLowerCase();
      
      if (current.className) {
        const classes = Array.from(current.classList)
          .filter(c => !c.includes('focus') && !c.includes('hover'))
          .slice(0, 2)
          .join('.');
        if (classes) selector += '.' + classes;
      }
      
      path.unshift(selector);
      
      if (current.id) break;
      
      current = current.parentElement;
      
      if (path.length > 5) break;
    }

    return path.join(' > ');
  }

  private async selectOption(select: HTMLSelectElement, value: string): Promise<void> {
    let option = Array.from(select.options).find(opt => 
      opt.value === value || 
      opt.text.toLowerCase().includes(value.toLowerCase())
    );

    if (option) {
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      select.dispatchEvent(new Event('blur', { bubbles: true }));
    }
  }

  private async selectRadio(selector: string, value: string): Promise<void> {
    const radios = document.querySelectorAll(selector) as NodeListOf<HTMLInputElement>;
    
    for (const radio of radios) {
      const labelText = radio.labels?.[0]?.textContent?.trim().toLowerCase() || '';
      if (radio.value === value || labelText.includes(value.toLowerCase())) {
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
