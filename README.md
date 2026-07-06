# Merchant Cancellation Discovery

An automation pipeline built to discover merchant account management and cancellation resources at scale.

The project was developed during my internship at **Amalgamic** to support product workflows around subscription management and cancellation optimization.

## Problem

Subscription services often hide cancellation and account management pages behind inconsistent navigation structures.

Manually locating these pages across thousands of merchants is slow and difficult.

This project automates that process.

## Features

- Automated merchant discovery
- Account/Login URL identification
- Merchant page crawling
- Search-based discovery pipeline
- Validation of discovered URLs

## Results

- Processed **1,100+ merchant domains**
- Successfully identified and validated **258 account/login URLs**
- Reduced manual merchant research effort

## Tech Stack

- JavaScript
- Puppeteer
- Node.js

## Workflow

```
Merchant List
      ↓
Search Discovery
      ↓
Website Crawl
      ↓
URL Validation
      ↓
Verified Login URL Dataset
```

## Future Improvements

- Playwright support
- CAPTCHA handling
- Parallel crawling
- Retry strategy
- Merchant categorization
- AI-assisted page classification
