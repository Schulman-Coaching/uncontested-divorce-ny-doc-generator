# NY Uncontested Divorce Document Generator

A web-based tool for generating the required documents for an uncontested divorce in New York State.

## Features

- 7-step wizard that walks users through entering all case information
- 31 form schemas with variable definitions for each NY divorce form
- 37 PDF form templates available for download
- Form selection with detailed variable inspection
- Case data export as JSON for document generation
- Feedback collection built in for attorney testing

## Quick Deploy to Vercel

### Option 1: Vercel CLI (fastest)
```bash
cd web-app
npx vercel login
npx vercel deploy --prod
```

### Option 2: GitHub + Vercel (recommended for ongoing updates)
1. Create a GitHub repo and push this code
2. Go to vercel.com and import the repo
3. Vercel auto-detects Next.js and deploys

### Option 3: Run Locally
```bash
cd web-app
npm install
npm run dev
```
Then open http://localhost:3000

## Disclaimer

This tool is for testing purposes only. Documents generated should be reviewed by a licensed attorney before filing. This is not legal advice.
