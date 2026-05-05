# Smart Scout

Smart Scout is a lightweight football recruitment web app for finding similar and underrated player alternatives. Search for a player, inspect their profile, compare their player DNA, and ask scout-style questions such as "Find me a cheaper right winger similar to Saka under 23."

The current MVP uses seeded PostgreSQL data so the full experience works locally without depending on a paid football data API.

## Features

- Player search with autocomplete-style results.
- Player profile pages with age, club, league, position, value, minutes, role/style tags, and season stats.
- Player DNA ratings for attacking output, creativity, ball progression, defensive work, pressing, and efficiency.
- Similar player recommendations with scores, filters, and scouting explanations.
- AI Scout Search for natural-language recruitment queries.
- Compare page for side-by-side player DNA, stats, and value comparison.

## Tech Stack

- Next.js App Router
- React
- TypeScript
- Prisma
- PostgreSQL
- Recharts
- Tailwind CSS

## Local Setup

Install dependencies:

```bash
npm install
```

Create a local `.env` file:

```bash
DATABASE_URL="postgresql://USER@localhost:5432/footballscout?schema=public"
```

Replace `USER` with your local PostgreSQL user if needed.

Create and seed the database:

```bash
npx prisma migrate dev
npm run seed
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Scripts

```bash
npm run dev      # Start the local Next.js dev server
npm run build    # Build the production app
npm run start    # Start the production server
npm run lint     # Run ESLint
npm run seed     # Seed the PostgreSQL database
```

## Data Model

The Prisma schema stores normalized recruitment data:

- leagues
- clubs
- players
- season stats
- player DNA vectors
- style tags

Market values are stored in thousands of euros. For example, `150000` means `EUR 150m`.

## AI Scout Search

The MVP search is deterministic and local. It parses natural-language constraints such as target player, position, age, market value, style hints, and "underrated" or "cheaper" intent, then ranks candidates using the similarity engine.

No OpenAI API key is required for the MVP.

## Future Data Integration

The project is designed to support a future live-data phase using Sportmonks. The intended production direction is daily refreshes for the top five European leagues:

- Premier League
- La Liga
- Bundesliga
- Serie A
- Ligue 1

Seed data should remain useful for local development, demos, and tests even after live ingestion is added.

## Notes

This is an MVP recruitment tool, not a complete production scouting platform. Authentication, saved shortlists, admin tooling, and live provider sync are intentionally out of scope for the first version.
