# Job Hunter Extension - Installation Guide

## Quick Start

### 1. Install Dependencies

```bash
cd job-hunter-extension
npm install
```

### 2. Development Mode

```bash
npm run dev
```

This will:
- Start Vite dev server
- Build extension to `dist/` folder
- Watch for file changes

### 3. Load Extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right)
3. Click "Load unpacked"
4. Select the `dist` folder from this project

### 4. Start Backend Server

```bash
cd ../backend
npm install
npm run dev
```

Backend should run on `http://localhost:3000`

## Configuration

### Backend Setup

1. Copy `.env.example` to `.env`:

```bash
cd backend
cp .env.example .env
```

2. Update `.env` with your values:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/jobhunter"
REDIS_URL="redis://localhost:6379"
PLATFORM_CLAUDE_API_KEY="sk-ant-your-key-here"
ENCRYPTION_KEY="generate-with-openssl-rand-hex-32"
JWT_SECRET="your-jwt-secret"
```

3. Generate encryption key:

```bash
openssl rand -hex 32
```

4. Run database migrations:

```bash
npm run db:migrate
```

### Extension Configuration

The extension automatically connects to `http://localhost:3000` in development.

For production, update `API_URL` in:
- `src/background/service-worker.ts`
- `src/popup/App.tsx`

## Docker Setup (Optional)

Run PostgreSQL and Redis with Docker Compose:

```bash
cd backend
docker-compose up -d
```

This starts:
- PostgreSQL on port 5432
- Redis on port 6379
- MinIO on port 9000

## Testing the Extension

### 1. Visit Supported Sites

Navigate to:
- https://linkedin.com/jobs
- https://naukri.com
- https://indeed.com

### 2. Check Console

Open DevTools (F12) and check:
- Console for `[JobHunter]` logs
- Network tab for API calls

### 3. Click Extension Icon

The popup should show:
- Current site adapter status
- Detected jobs count
- Apply button (if on job page)

## Troubleshooting

### Extension Not Loading

1. Check for errors in `chrome://extensions/`
2. Ensure `dist` folder exists
3. Try rebuilding: `npm run build`

### No Connection to Backend

1. Verify backend is running on port 3000
2. Check CORS settings in backend
3. Look for WebSocket connection errors in console

### Form Not Being Filled

1. Open DevTools on the job site
2. Look for `[JobHunter]` and `[RPA]` logs
3. Check if adapter was detected
4. Verify form fields are being extracted

### OTP/CAPTCHA Not Detected

1. Check console for trigger logs
2. Verify MutationObserver is running
3. Ensure backend WebSocket connection is active

## Production Build

```bash
npm run build
```

This creates an optimized build in `dist/` ready for:
- Chrome Web Store submission
- Self-hosting
- Distribution to users

## Chrome Web Store Submission

1. Build extension: `npm run build`
2. Zip the `dist` folder
3. Go to Chrome Web Store Developer Dashboard
4. Upload zip file
5. Fill in store listing details
6. Submit for review

## Environment-Specific Builds

### Development
```bash
npm run dev
```
- Source maps enabled
- Hot reload
- Verbose logging

### Production
```bash
npm run build
```
- Minified code
- No source maps
- Production API endpoints

## Updating the Extension

After making code changes:

1. Save files (Vite will auto-rebuild if using `npm run dev`)
2. Go to `chrome://extensions/`
3. Click refresh icon on Job Hunter extension
4. Reload the job site page you're testing

## Common Issues

### "Uncaught TypeError: Cannot read property 'detectJobListings' of null"

**Cause:** No adapter found for current site

**Fix:** You're on an unsupported site. Extension only works on LinkedIn, Naukri, Indeed currently.

### "WebSocket connection failed"

**Cause:** Backend server not running or wrong URL

**Fix:** Start backend server with `npm run dev` in backend folder

### "Fields not being filled"

**Cause:** Form structure changed or pattern matching failed

**Fix:** Check console logs for RPA success rate. If < 70%, form template may need update.

## Support

For issues:
1. Check console logs for error messages
2. Verify backend is running and accessible
3. Test on supported sites (LinkedIn, Naukri, Indeed)
4. Review adapter code for site-specific issues

## Next Steps

After installation:
1. Create user account at `http://localhost:3000`
2. Upload your documents (resume, Aadhaar, PAN, etc.)
3. Complete your profile
4. Visit a job site and click extension icon
5. Click "Auto Apply" on a job listing

Enjoy automated job applications! 🚀
