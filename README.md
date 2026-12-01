This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Set up Supabase

1. Create a Supabase project.
2. In the Supabase SQL Editor, run `supabase/migrations/20261130230000_initial_schema.sql`.
3. Copy `.env.example` to `.env.local` and set the project URL and publishable key from **Project Settings → API**.
4. Add `SUPABASE_SERVICE_ROLE_KEY` only when enabling account deletion. Keep it server-side; never expose or commit it.
5. In **Authentication → URL Configuration**, set the site URL to your deployed origin and add `http://localhost:3000/auth/callback` and `http://localhost:3000/reinitialiser-mot-de-passe` as local redirect URLs. Add their production equivalents before deployment.
6. Configure an email provider under **Authentication → SMTP Settings** before accepting public sign-ups; the default email service is rate-limited.

Supabase Row Level Security restricts private library data to its owner. Profiles and reviews are visible to signed-in users; friendship requests and messages are limited to their participants.

For deployment, set the same environment variables in the hosting provider, apply the migration to the production Supabase project, and add production callback URLs in Supabase Auth. Never expose the service-role key in a `NEXT_PUBLIC_` variable.
