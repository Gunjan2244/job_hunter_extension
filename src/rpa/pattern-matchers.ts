// src/rpa/pattern-matchers.ts

export class PatternMatchers {
  // Phone number patterns (Indian focus)
  private static PHONE_PATTERNS = [
    /mobile|phone|contact.*number|phone.*number|cell/i,
    /मोबाइल|फ़ोन/i,
  ];

  // Email patterns
  private static EMAIL_PATTERNS = [
    /email|e-mail|mail.*address|email.*id/i,
    /ईमेल|इलेक्ट्रॉनिक.*मेल/i,
  ];

  // Name patterns
  private static NAME_PATTERNS = {
    first: /first.*name|fname|given.*name|प्रथम.*नाम/i,
    last: /last.*name|lname|surname|family.*name|उपनाम/i,
    full: /full.*name|complete.*name|your.*name|पूरा.*नाम/i,
  };

  // Indian ID patterns
  private static AADHAAR_PATTERNS = [
    /aadhaar|aadhar|आधार|uid.*number|unique.*id/i,
  ];

  private static PAN_PATTERNS = [
    /\bpan\b|permanent.*account.*number|पैन/i,
  ];

  private static PASSPORT_PATTERNS = [
    /passport|पासपोर्ट/i,
  ];

  // Date patterns
  private static DOB_PATTERNS = [
    /date.*of.*birth|dob|birth.*date|जन्म.*तिथि/i,
  ];

  // Address patterns
  private static ADDRESS_PATTERNS = {
    line1: /address.*line.*1|address1|street.*address|पता.*1/i,
    line2: /address.*line.*2|address2|पता.*2/i,
    city: /city|town|नगर|शहर/i,
    state: /state|province|राज्य/i,
    pincode: /pin.*code|postal.*code|zip|पिन.*कोड/i,
  };

  // Professional info patterns
  private static EXPERIENCE_PATTERNS = [
    /experience|years.*of.*exp|total.*exp|अनुभव/i,
  ];

  private static COMPANY_PATTERNS = [
    /current.*company|employer|organization|कंपनी/i,
  ];

  private static DESIGNATION_PATTERNS = [
    /designation|title|position|role|job.*title|पदनाम/i,
  ];

  private static SALARY_PATTERNS = {
    current: /current.*salary|current.*ctc|present.*ctc|वर्तमान.*वेतन/i,
    expected: /expected.*salary|expected.*ctc|desired.*salary|अपेक्षित.*वेतन/i,
  };

  private static NOTICE_PERIOD_PATTERNS = [
    /notice.*period|availability|when.*can.*you.*start|नोटिस.*अवधि/i,
  ];

  // Education patterns
  private static EDUCATION_PATTERNS = {
    degree: /degree|qualification|education|डिग्री|योग्यता/i,
    university: /university|college|institute|विश्वविद्यालय/i,
    year: /graduation.*year|passing.*year|year.*of.*completion/i,
  };

  // Boolean question patterns
  private static WORK_AUTH_PATTERNS = [
    /authorized.*to.*work|work.*authorization|legally.*authorized/i,
  ];

  private static SPONSORSHIP_PATTERNS = [
    /require.*sponsorship|need.*sponsorship|visa.*sponsorship/i,
  ];

  /**
   * Match field type using regex patterns
   * Returns field type WITHOUT any AI call
   */
  static matchFieldType(
    fieldLabel: string,
    fieldName: string,
    fieldId: string
  ): string | null {
    const searchText = `${fieldLabel} ${fieldName} ${fieldId}`.toLowerCase();

    // Phone
    if (this.PHONE_PATTERNS.some(p => p.test(searchText))) {
      return 'phone';
    }

    // Email
    if (this.EMAIL_PATTERNS.some(p => p.test(searchText))) {
      return 'email';
    }

    // Indian IDs
    if (this.AADHAAR_PATTERNS.some(p => p.test(searchText))) {
      return 'aadhaar';
    }

    if (this.PAN_PATTERNS.some(p => p.test(searchText))) {
      return 'pan';
    }

    if (this.PASSPORT_PATTERNS.some(p => p.test(searchText))) {
      return 'passport';
    }

    // Date of Birth
    if (this.DOB_PATTERNS.some(p => p.test(searchText))) {
      return 'dob';
    }

    // Names
    if (this.NAME_PATTERNS.first.test(searchText)) return 'firstName';
    if (this.NAME_PATTERNS.last.test(searchText)) return 'lastName';
    if (this.NAME_PATTERNS.full.test(searchText)) return 'fullName';

    // Address
    if (this.ADDRESS_PATTERNS.line1.test(searchText)) return 'addressLine1';
    if (this.ADDRESS_PATTERNS.line2.test(searchText)) return 'addressLine2';
    if (this.ADDRESS_PATTERNS.city.test(searchText)) return 'city';
    if (this.ADDRESS_PATTERNS.state.test(searchText)) return 'state';
    if (this.ADDRESS_PATTERNS.pincode.test(searchText)) return 'pincode';

    // Professional
    if (this.EXPERIENCE_PATTERNS.some(p => p.test(searchText))) return 'experience';
    if (this.COMPANY_PATTERNS.some(p => p.test(searchText))) return 'currentCompany';
    if (this.DESIGNATION_PATTERNS.some(p => p.test(searchText))) return 'currentTitle';
    if (this.SALARY_PATTERNS.current.test(searchText)) return 'currentSalary';
    if (this.SALARY_PATTERNS.expected.test(searchText)) return 'expectedSalary';
    if (this.NOTICE_PERIOD_PATTERNS.some(p => p.test(searchText))) return 'noticePeriod';

    // Education
    if (this.EDUCATION_PATTERNS.degree.test(searchText)) return 'degree';
    if (this.EDUCATION_PATTERNS.university.test(searchText)) return 'university';
    if (this.EDUCATION_PATTERNS.year.test(searchText)) return 'graduationYear';

    // Boolean questions
    if (this.WORK_AUTH_PATTERNS.some(p => p.test(searchText))) return 'workAuthorization';
    if (this.SPONSORSHIP_PATTERNS.some(p => p.test(searchText))) return 'requireSponsorship';

    return null; // Couldn't match with RPA - will need AI
  }

  /**
   * Validate data format using regex
   */
  static validateFormat(fieldType: string, value: string): boolean {
    switch (fieldType) {
      case 'phone':
        // Indian mobile: starts with 6-9, 10 digits
        return /^[6-9]\d{9}$/.test(value.replace(/\s+/g, ''));

      case 'email':
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

      case 'aadhaar':
        // 12 digits, optional spaces
        return /^\d{4}\s?\d{4}\s?\d{4}$/.test(value);

      case 'pan':
        // Format: ABCDE1234F
        return /^[A-Z]{5}\d{4}[A-Z]$/.test(value);

      case 'pincode':
        // Indian PIN: 6 digits
        return /^\d{6}$/.test(value);

      case 'passport':
        // Indian passport: A-Z followed by 7-8 digits
        return /^[A-Z]\d{7,8}$/.test(value);

      default:
        return true; // No validation for other types
    }
  }

  /**
   * Format data according to field type
   */
  static formatValue(fieldType: string, value: string): string {
    switch (fieldType) {
      case 'phone':
        // Remove spaces and formatting
        return value.replace(/\s+/g, '').replace(/[^\d]/g, '');

      case 'aadhaar':
        // Format: XXXX XXXX XXXX
        const aadhaar = value.replace(/\s+/g, '');
        return aadhaar.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');

      case 'pan':
        // Uppercase
        return value.toUpperCase();

      case 'email':
        // Lowercase
        return value.toLowerCase();

      case 'dob':
        // Ensure DD/MM/YYYY format
        if (value.includes('-')) {
          // Convert YYYY-MM-DD to DD/MM/YYYY
          const [year, month, day] = value.split('-');
          return `${day}/${month}/${year}`;
        }
        return value;

      default:
        return value;
    }
  }

  /**
   * Get confidence score for pattern match
   */
  static getConfidence(
    fieldType: string,
    fieldLabel: string,
    fieldName: string
  ): number {
    const searchText = `${fieldLabel} ${fieldName}`.toLowerCase();
    
    // High confidence: exact keyword match
    const exactMatches: Record<string, string[]> = {
      email: ['email', 'ईमेल'],
      phone: ['mobile', 'phone', 'मोबाइल'],
      aadhaar: ['aadhaar', 'आधार'],
      pan: ['pan', 'पैन'],
      firstName: ['first name', 'प्रथम नाम'],
      lastName: ['last name', 'उपनाम'],
    };

    for (const [type, keywords] of Object.entries(exactMatches)) {
      if (type === fieldType) {
        for (const keyword of keywords) {
          if (searchText === keyword) return 0.95;
          if (searchText.includes(keyword)) return 0.85;
        }
      }
    }

    // Medium confidence: pattern match
    return 0.75;
  }
}
