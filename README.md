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
"# Availaesthetics" 
# Media storage deployment notes

Uploaded Media Library files are stored outside `public/` in the directory configured by
`MEDIA_STORAGE_DIR` (default: `backend/storage/media`). Production deployments must mount
that directory on persistent storage, include it in backups alongside the MariaDB database,
and restore the database and media volume as one consistent set. Uploaded files are runtime
data and must not be committed to Git.

The application accepts JPEG, PNG and WebP images up to `MEDIA_MAX_UPLOAD_MB` (10 MiB by
default). Reverse proxies and hosting platforms must use an upload/body limit of at least
11 MiB so multipart overhead can reach the application. Public delivery is authorized from
published CMS references; do not expose the storage directory as an unrestricted static mount.

