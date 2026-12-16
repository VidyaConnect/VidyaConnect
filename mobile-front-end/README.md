# VidyaConnect Mobile Frontend

This folder contains the React Native mobile frontend for VidyaConnect using Expo Router.

## Setup

1. Use Node.js 18:

   This Expo SDK 49 project requires Node.js 18. Node.js 24 causes
   `ENOENT` errors while Metro creates its `.expo` cache.

   ```bash
   nvm install 18.20.8
   nvm use 18.20.8
   node --version
   ```

   The expected Node.js version is `v18.20.8`.

2. Install dependencies:

   ```bash
   cd mobile-front-end
   npm install
   ```

3. Start the Expo development server:

   ```bash
   npm run start
   ```

## Project structure

- `src/app` - Expo Router pages and route layout
- `src/components` - reusable UI components
- `src/constants` - shared theme and route constants
- `src/context` - application context and auth state
- `src/features` - domain-specific feature modules
- `src/services` - HTTP client and backend service helpers
- `src/types` - shared TypeScript models
- `src/utils` - utility helpers

## Next steps

The mobile frontend is scaffolded for attendance, role-aware navigation, and backend integration. Next, implement attendance APIs, upload flows, and push notifications.
