# Job Hunter Extension

AI-powered job application automation with RPA-first architecture.

## Features

- ✅ **Site-Specific Adapters** for LinkedIn, Naukri, Indeed
- ✅ **RPA-First Approach** (95% form filling without AI)
- ✅ **Pattern Matching** with regex for Indian fields (Aadhaar, PAN, etc.)
- ✅ **Anchor Detection** for reliable field identification
- ✅ **Form Template Caching** (0 AI calls for known forms)
- ✅ **Human-in-the-Loop** for OTP and CAPTCHA
- ✅ **Multi-language Support** (English, Hindi)

## Architecture

```
Extension Content Script (Site Adapters + RPA)
           ↕
Backend Server (AI as Fallback)
           ↕
Database (Form Templates + User Data)
```

## Installation

### Development Setup

```bash
npm install
npm run dev
```

Then load the `dist` folder as an unpacked extension in Chrome.

### Build for Production

```bash
npm run build
```

## Supported Job Sites

1. **LinkedIn** - Full support with Easy Apply
2. **Naukri.com** - Hindi/English support
3. **Indeed** - Indeed Apply support
4. **More coming soon**

## How It Works

### 1. RPA Pattern Matching (No AI)
- Detects 90%+ fields using regex patterns
- Matches: name, email, phone, Aadhaar, PAN, address, etc.
- No API calls needed

### 2. Site Adapters
- Custom logic for each job site
- Handles site-specific UI patterns
- Knows where Apply buttons are

### 3. Form Template Caching
- First application on a site uses 1 AI call
- Saves form structure to database
- Next applications use cache (0 AI calls)

### 4. AI Fallback
- Only used for unknown/custom fields
- Single batched API call
- Learns and improves over time

### 5. Human-in-the-Loop
- Pauses for OTP input
- Pauses for CAPTCHA solve
- Retry logic (max 3 attempts)

## Project Structure

```
src/
├── adapters/          # Site-specific adapters
│   ├── base-adapter.ts
│   ├── linkedin-adapter.ts
│   ├── naukri-adapter.ts
│   ├── indeed-adapter.ts
│   └── adapter-registry.ts
├── rpa/              # RPA components
│   ├── pattern-matchers.ts
│   ├── anchor-detector.ts
│   └── rpa-engine.ts
├── content/          # Content scripts
│   └── content-main.ts
├── background/       # Service worker
│   └── service-worker.ts
├── popup/            # Extension UI
│   └── App.tsx
└── utils/            # Helper functions
```

## Configuration

Create `.env` file in backend:

```env
DATABASE_URL="postgresql://..."
PLATFORM_CLAUDE_API_KEY="sk-ant-..."
ENCRYPTION_KEY="..."
```

## Performance Metrics

| Scenario | RPA Match | AI Calls | Time |
|----------|-----------|----------|------|
| LinkedIn (cached) | 100% | 0 | 1s |
| Naukri (first time) | 90% | 1 | 3s |
| Indeed (cached) | 100% | 0 | 1s |

## License

MIT
# job_hunter_extension
