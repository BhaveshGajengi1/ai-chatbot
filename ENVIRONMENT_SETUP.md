# Environment Setup Guide

## Required Environment Variables

To run the AI chatbot application, you need to set up the following environment variables in a `.env.local` file in the root directory.

### 1. Database (PostgreSQL) - **REQUIRED**

```bash
POSTGRES_URL=postgresql://username:password@host:port/database
```

**How to get it:**

#### Option A: Vercel Postgres (Recommended)
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your project or create a new one
3. Go to "Storage" tab
4. Click "Create Database" → "Postgres"
5. Copy the `POSTGRES_URL` connection string

#### Option B: Local PostgreSQL
1. Install PostgreSQL locally
2. Create a database: `createdb ai_chatbot`
3. Use connection string: `postgresql://postgres:password@localhost:5432/ai_chatbot`

#### Option C: Other Providers
- **Supabase**: [https://supabase.com](https://supabase.com) - Free tier available
- **Neon**: [https://neon.tech](https://neon.tech) - Serverless Postgres
- **Railway**: [https://railway.app](https://railway.app) - Easy deployment

---

### 2. Authentication Secret - **REQUIRED**

```bash
AUTH_SECRET=your-random-secret-here
```

**How to generate:**

```bash
# Option 1: Using OpenSSL
openssl rand -base64 32

# Option 2: Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# Option 3: Online
# Visit: https://generate-secret.vercel.app/32
```

---

### 3. AI Gateway API Key - **OPTIONAL** (for non-Vercel deployments)

```bash
AI_GATEWAY_API_KEY=your-api-key-here
```

**How to get it:**
1. Go to [Vercel AI Gateway](https://vercel.com/ai-gateway)
2. Create an API key
3. Copy and paste it here

**Note**: If deploying to Vercel, this is handled automatically via OIDC tokens.

---

### 4. Vercel Blob Storage - **OPTIONAL** (for file uploads)

```bash
BLOB_READ_WRITE_TOKEN=your-blob-token-here
```

**How to get it:**
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your project
3. Go to "Storage" tab
4. Click "Create Database" → "Blob"
5. Copy the `BLOB_READ_WRITE_TOKEN`

---

### 5. Redis - **OPTIONAL** (for production rate limiting)

```bash
REDIS_URL=redis://default:password@host:port
```

**How to get it:**

#### Option A: Vercel KV (Recommended)
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your project
3. Go to "Storage" tab
4. Click "Create Database" → "KV"
5. Copy the `REDIS_URL`

#### Option B: Upstash (Free tier)
1. Go to [Upstash](https://upstash.com)
2. Create a Redis database
3. Copy the connection URL

**Note**: If not set, the app will use in-memory rate limiting (works for development).

---

## Creating .env.local File

Create a file named `.env.local` in the root directory:

```bash
# Required
POSTGRES_URL=postgresql://username:password@host:port/database
AUTH_SECRET=your-random-secret-here

# Optional (for production)
AI_GATEWAY_API_KEY=your-api-key-here
BLOB_READ_WRITE_TOKEN=your-blob-token-here
REDIS_URL=redis://default:password@host:port
```

---

## Quick Start for Development

**Minimum required for local development:**

```bash
# .env.local
POSTGRES_URL=postgresql://postgres:password@localhost:5432/ai_chatbot
AUTH_SECRET=$(openssl rand -base64 32)
```

---

## Verification

After creating `.env.local`, verify it works:

```bash
# Test database connection
npm run db:studio

# Run migrations
npx tsx lib/db/migrations/run-migration.ts

# Start development server
npm run dev
```

---

## Security Notes

⚠️ **NEVER commit `.env.local` to git**
- The file is already in `.gitignore`
- Never share your secrets publicly
- Rotate secrets if accidentally exposed

✅ **Use different secrets for:**
- Development (local)
- Staging (test environment)
- Production (live application)

---

## Troubleshooting

### "POSTGRES_URL environment variable is not set"
- Make sure `.env.local` exists in the root directory
- Check that the variable name is exactly `POSTGRES_URL`
- Restart your development server after creating the file

### "Connection refused" or "Connection timeout"
- Check that PostgreSQL is running
- Verify the host, port, username, and password
- Check firewall settings

### "Authentication failed"
- Verify username and password are correct
- Check that the user has permissions to access the database

---

## Next Steps

Once environment variables are set:
1. Run database migrations: `npx tsx lib/db/migrations/run-migration.ts`
2. Start development server: `npm run dev`
3. Visit `http://localhost:3000`
