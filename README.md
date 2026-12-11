# HotelBoost AI v2 — Secure AI integration starter

This version upgrades the front-end prototype with an authenticated Supabase backend and a server-side OpenAI call.

## Included
- `index.html`: responsive mobile-first app with sign-up/sign-in, hotel profile, AI guest reply, and AI marketing caption.
- `app-config.example.js`: browser-safe Supabase project URL and anon key configuration.
- `supabase/schema.sql`: profile table and row-level security policies.
- `supabase/functions/hotel-assistant/index.ts`: authenticated Edge Function that loads only the signed-in user's hotel profile and calls OpenAI using a server-side secret.

## Setup (phone-friendly, using browser dashboards)
You need a Supabase account and an OpenAI API account with API billing enabled. The app code can be edited from GitHub's mobile website or another mobile code editor.

### 1. Create Supabase project
1. Create a project in the Supabase dashboard.
2. Open SQL Editor and run all of `supabase/schema.sql`.
3. In Project Settings > API, copy the Project URL and anon/public key. Do not copy or expose the service-role key.

### 2. Configure the front end
1. Make a copy of `app-config.example.js` named `app-config.js`.
2. Replace `YOUR_PROJECT_REF` and `YOUR_SUPABASE_ANON_PUBLIC_KEY`.
3. The `functionUrl` must use your actual project reference.
4. Keep `app-config.js` out of public source control if you prefer, although the anon key is designed to be public and protected by RLS. Never put the OpenAI key or Supabase service-role key in this file.

### 3. Deploy the Edge Function
The simplest reliable deployment path is Supabase CLI from a computer or cloud development environment:
1. Install Supabase CLI and log in.
2. Link the project: `supabase link --project-ref YOUR_PROJECT_REF`
3. Set the AI secret: `supabase secrets set OPENAI_API_KEY=YOUR_OPENAI_API_KEY`
4. Deploy: `supabase functions deploy hotel-assistant`
5. Keep JWT verification enabled (the function expects an authenticated user).

If using the Supabase dashboard's Edge Function editor, create a function named `hotel-assistant`, paste the contents of `supabase/functions/hotel-assistant/index.ts`, and set the `OPENAI_API_KEY` secret in the function secrets settings. Supabase supplies `SUPABASE_URL` and `SUPABASE_ANON_KEY` to deployed functions.

### 4. Host the web app
Upload `index.html` and your configured `app-config.js` to a static host such as a GitHub Pages-compatible host or another static hosting provider. Use HTTPS. Hosting free tiers and availability can change. You can also test locally by opening the HTML file, but browser auth and cross-origin function calls are best tested on an HTTPS deployment.

### 5. Test
- Create a test account using an email you can access.
- If email confirmation is enabled, confirm the email before signing in.
- Save a test hotel profile with sample facts.
- Ask whether a room is available: the assistant should not claim live availability.
- Ask about an amenity not in the profile: it should not invent one.
- Generate a marketing caption with no offer details: it should not invent a discount.
- Create a second account and confirm it cannot read the first account's hotel profile.

## Cost and production cautions
- Supabase has a free tier, but limits and terms can change.
- OpenAI API usage is billed separately; ChatGPT subscriptions do not include API credits. Set a low usage budget/limit in the API platform and monitor usage.
- `gpt-4o-mini` is configured as a cost-conscious model choice; check current model availability and pricing before launch.
- This starter has no payment integration, rate limiting, abuse monitoring, audit log, or automated backup. Add these before accepting paying customers.
- Do not store sensitive identity documents or payment-card data. Add a privacy notice and deletion workflow before real customer use.
- Amharic output must be reviewed by fluent speakers before customer-facing production.
- The generated text is a draft only. Staff must verify rates, room availability, policies, and booking details.

## Current scope
Included: authenticated accounts, per-user profile storage with RLS, server-side AI generation for replies and captions, mobile-responsive UI.
Not included: confirmed reservations, live inventory, WhatsApp/Instagram automation, payments, multi-staff hotel teams, analytics, or a native app.
