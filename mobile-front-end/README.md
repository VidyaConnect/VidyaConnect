# VidyaConnect Mobile Frontend

This folder contains the React Native mobile frontend for VidyaConnect using Expo Router.

## Setup

1. Install dependencies:

   ```bash
   cd mobile-front-end
   npm install
   ```

2. Start the Expo development server:

   ```bash
   npm run start
   ```

The mobile app derives the communication API URL from `EXPO_PUBLIC_API_BASE_URL` and
uses port `3009`. If the communication service is hosted elsewhere, set
`EXPO_PUBLIC_COMMUNICATION_API_BASE_URL` to its `/api/communication` URL.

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
