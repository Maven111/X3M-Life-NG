# X3M Life NG

**An Agency Life Simulation Game**

X3M Life NG is a career and lifestyle simulation game inspired by the fast-paced world of advertising and creative agencies. Set in a fictionalised version of X3M Ideas, Lagos, Nigeria, the game lets players experience the professional and personal realities of working in an advertising agency.

Players begin their careers as entry-level professionals, take on creative and strategic assignments, build workplace relationships, develop their skills, earn salaries, manage their finances and progress through the agency's career structure.

The game combines office simulation, career progression, advertising knowledge, AI-powered assessments and an in-game Nigerian economy to create an interactive agency-life experience.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Core Features](#core-features)
- [Career Tracks](#career-tracks)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [AI and Knowledge Base](#ai-and-knowledge-base)
- [Game Mechanics](#game-mechanics)
- [Development Guidelines](#development-guidelines)
- [Testing](#testing)
- [Deployment](#deployment)
- [Project Status](#project-status)

---

## Project Overview

X3M Life NG simulates the experience of building a career in a Nigerian advertising agency.

Players navigate an interactive office environment, complete assignments, participate in workplace activities and make decisions that influence their professional development and personal lifestyle.

The game is designed around five core career tracks, a structured progression system and an economy built around the Nigerian Naira (NGN).

### Game Setting

- **Location:** Lagos, Nigeria
- **Environment:** Interactive advertising agency office
- **Work structure:** Simulated 9–5 agency workday
- **Workday duration:** Four in-game working hours
- **Economy:** Nigerian Naira (NGN)
- **Visual direction:** Low-poly 3D office simulation
- **Movement:** Click-to-move navigation
- **Game experience:** Career, workplace, social and lifestyle simulation

The game uses fictionalised agency scenarios and assessment content for gameplay. It is not intended to reproduce confidential client briefs, internal company policies or private employee information.

---

## Core Features

### 1. Character Creation and Authentication

Players can create accounts, authenticate and establish their in-game professional identities.

Core functionality includes:

- User authentication.
- Player profiles.
- Character creation.
- Career-track selection.
- Role-specific employment offers.
- Initial career and salary configuration.

Authentication is handled through Supabase Auth.

### 2. Career Progression

Players build careers within their selected professional tracks.

Career progression involves:

- Completing assigned briefs.
- Developing professional skills.
- Improving performance.
- Meeting assessment requirements.
- Advancing through job levels.
- Receiving promotions.
- Negotiating salary.
- Maintaining employment performance.

The game also incorporates the possibility of poor performance and employment consequences.

### 3. Brief and Assessment System

The brief system provides structured professional assignments based on advertising and marketing scenarios.

Brief creation follows a hybrid model, combining predefined content with structured assignment and assessment logic.

Current design decisions include:

- Five mandatory briefs per career level.
- Ten questions per brief.
- Mixed assessment deadlines.
- Multiple assessment formats.

Supported assessment formats include:

- Multiple-choice questions.
- True or false.
- Fill-in-the-gap.
- Scenario-based questions.
- Open-ended professional responses.

Creative and strategic responses, including headlines, copylines and strategic recommendations, are evaluated using quality-based assessment criteria rather than simple exact-answer matching.

### 4. AI-Powered Assessment

Gemini powers selected AI-driven assessment and evaluation workflows.

AI evaluation considers the player's response, relevant professional knowledge and the assessment rubric.

The system is designed to:

- Interpret written submissions.
- Evaluate professional reasoning.
- Assess creative and strategic responses.
- Provide structured feedback.
- Reference relevant knowledge-base material.
- Preserve evaluation records for traceability.

The fixed assessment rubric remains the authority for numerical scoring. AI-generated evaluations do not independently control critical game records.

### 5. Interactive 3D Office

The game features a low-poly 3D agency environment where players can navigate the office and interact with relevant locations.

Planned and evolving office destinations include:

- Individual workstations.
- Meeting areas.
- Human Resources.
- Water dispenser and break areas.
- Other interactive office spaces.

The environment is designed to support desktop and mobile experiences.

### 6. Nigerian Economy and Lifestyle Simulation

Players earn and manage money through the in-game economy.

Economic systems are designed around the Nigerian Naira.

Potential gameplay activities include:

- Receiving salaries.
- Negotiating compensation.
- Managing wallets.
- Making purchases.
- Acquiring lifestyle assets.
- Managing savings.
- Purchasing vehicles.
- Renting or acquiring accommodation.

Financial transactions are intended to be controlled and recorded by the backend.

### 7. Workplace Relationships and NPCs

The simulation includes non-player characters (NPCs) representing colleagues and other people within the agency environment.

NPC-related systems are designed to support:

- Workplace conversations.
- Professional relationships.
- Social interactions.
- Contextual dialogue.
- Office events.
- Player engagement.

### 8. Game Clock and Scheduling

The game uses a server-controlled clock to manage the passage of in-game time.

The clock architecture supports accelerated game time, scheduling and offline time handling.

Game progression and time-sensitive activities must be validated by the backend rather than relying exclusively on the player's device clock.

---

## Career Tracks

Players can begin their careers in one of five professional tracks.

| Career Track     | Description                                                                                                           |
| ---------------- | --------------------------------------------------------------------------------------------------------------------- |
| Copywriting      | Develops advertising concepts, headlines, taglines, scripts and campaign copy.                                        |
| Art Direction    | Focuses on visual communication, creative direction, design thinking and translating concepts into visual directions. |
| Brand Strategy   | Focuses on consumer understanding, insights, positioning, propositions and strategic thinking.                        |
| Digital Strategy | Covers digital planning, media strategy, content, performance marketing, analytics and optimisation.                  |
| Brand Management | Covers brand management, account management, campaign coordination, client relationships and brand growth.            |

Each track has its own knowledge base, assessments and professional development pathway.

---

## Technology Stack

| Technology        | Purpose                                                           |
| ----------------- | ----------------------------------------------------------------- |
| Next.js           | Application framework and frontend/backend application structure. |
| React             | User interface development.                                       |
| TypeScript        | Type-safe application development.                                |
| Supabase          | PostgreSQL database infrastructure and authentication.            |
| Prisma ORM        | Database access, schema management and migrations.                |
| PostgreSQL        | Relational database.                                              |
| pgvector          | Vector storage and similarity search for RAG.                     |
| Gemini            | AI-powered assessment and selected dialogue workflows.            |
| React Three Fiber | 3D environment rendering within React.                            |
| Three.js          | 3D graphics and interactive environment.                          |
| Vercel            | Intended application deployment platform.                         |

---

## System Architecture

X3M Life NG follows a backend-authoritative architecture.

The frontend handles player interaction, interface rendering and game-world presentation. The backend validates gameplay actions, processes business rules and controls persistent game data.

### Architectural Principles

**1. Server-authoritative gameplay**

Critical gameplay decisions are validated and processed on the server.

These include:

- Wallet balances.
- Financial transactions.
- Salaries.
- Promotions.
- Employment status.
- Career progression.
- Assessment outcomes.
- Deadlines.
- Game time.

**2. Separation of authentication and application data**

Supabase Auth manages user authentication, while the application's PostgreSQL database stores player profiles and game-related information.

Player records are linked to their corresponding authentication identities.

**3. AI does not control critical game state**

Gemini supports assessment, feedback and selected conversational experiences.

It must not independently write to or control critical records such as player wallets, salaries, employment status, promotions or financial transactions.

**4. Auditable records**

Important game activities should be recorded to support consistency, debugging and accountability.

This includes transactions, assessments, evaluations and relevant AI interactions.

**5. Versioned assessment and knowledge systems**

Brief versions, assessment criteria and knowledge-base references should be traceable to preserve evaluation consistency.

---

## Project Structure

The application uses the Next.js App Router architecture.

A recommended high-level organisation is:

```text
x3m-life-ng/
│
├── public/
│   ├── assets/
│   ├── models/
│   ├── textures/
│   └── sounds/
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (game)/
│   │   ├── api/
│   │   └── layout.tsx
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── game/
│   │   └── office/
│   │
│   ├── features/
│   │   ├── authentication/
│   │   ├── career/
│   │   ├── briefs/
│   │   ├── economy/
│   │   ├── office/
│   │   ├── npc/
│   │   └── player/
│   │
│   ├── lib/
│   │   ├── prisma.ts
│   │   ├── supabase/
│   │   └── utils/
│   │
│   ├── services/
│   │   ├── rag/
│   │   ├── ai/
│   │   ├── brief-assessment/
│   │   ├── game-clock/
│   │   └── economy/
│   │
│   └── types/
│
├── .env.example
├── .env.local
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

*This is a logical reference structure. The actual repository may organise modules and directories differently.*

---

## Getting Started

### Prerequisites

Before setting up the project, ensure you have:

- Node.js installed.
- npm or another package manager supported by the repository.
- Git installed.
- A Supabase project.
- Access to the project's environment configuration.
- A Gemini API key for AI-powered functionality.

### 1. Clone the Repository

```bash
git clone <repository-url>
```

Navigate into the project:

```bash
cd x3m-life-ng
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a local environment file:

```bash
cp .env.example .env.local
```

Add the required credentials and configuration values.

See the [Environment Variables](#environment-variables) section.

### 4. Generate the Prisma Client

```bash
npx prisma generate
```

### 5. Apply Database Migrations

For an existing database with committed migrations:

```bash
npx prisma migrate deploy
```

For local development when creating and testing new migrations:

```bash
npx prisma migrate dev
```

Do not use development migration commands against the production database.

### 6. Start the Development Server

```bash
npm run dev
```

Open the application in your browser:

```text
http://localhost:3000
```

Check `package.json` for the exact scripts and package-manager commands configured in the repository.

---

## Environment Variables

The application requires environment variables for database connectivity, authentication, application configuration and AI services.

Example `.env.example`:

```env
# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# Database
DATABASE_URL=
DIRECT_URL=

# Game Configuration
GAME_TIME_ACCELERATION_MULTIPLIER=2

# Gemini AI
GEMINI_API_KEY=
```

**Important configuration notes:**

- `DATABASE_URL` should use the appropriate pooled Supabase connection when configured for PgBouncer.
- `DIRECT_URL` should use a direct database connection for Prisma operations that require it.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are public application configuration values.
- `GEMINI_API_KEY` is a server-side secret. Its exact environment variable name should match the implementation.
- The game time multiplier controls the configured rate of in-game time acceleration.
- Never commit `.env.local` or production secrets to version control.
- Never expose Supabase service-role credentials or private API keys in client-side code.

---

## Database Setup

The project uses Supabase PostgreSQL with Prisma ORM.

Prisma manages the database schema, relationships and migration history.

### Database Workflow

Generate Prisma Client after schema changes:

```bash
npx prisma generate
```

Create a migration during development:

```bash
npx prisma migrate dev --name describe_your_change
```

Apply committed migrations:

```bash
npx prisma migrate deploy
```

Inspect the database schema:

```bash
npx prisma studio
```

### Database Design Principles

- Authentication identities remain separate from application-level player records.
- Player data must be linked to authenticated users.
- Critical gameplay operations must be validated server-side.
- Financial transactions should be auditable.
- Assessment submissions and evaluations should be traceable.
- Briefs and their versions should be managed consistently.
- Knowledge-base documents and chunks should retain their source references.
- Database migrations should be committed and reproducible.

---

## AI and Knowledge Base

X3M Life NG uses Retrieval-Augmented Generation (RAG) to provide relevant professional knowledge to selected AI workflows.

The RAG system combines a curated knowledge base, vector similarity search and Gemini-powered processing.

### Knowledge Base Categories

The knowledge base includes:

| Knowledge Base               | Purpose                                                              |
| ---------------------------- | -------------------------------------------------------------------- |
| Advertising Fundamentals     | Shared advertising principles and industry knowledge.                |
| X3M Ideas Information        | Public agency information and relevant agency context.               |
| Digital Strategy             | Digital marketing, media planning, analytics and performance.        |
| Brand Strategy               | Consumer insights, positioning, propositions and strategic thinking. |
| Copywriting                  | Advertising writing, creative development and communication.         |
| Art Direction                | Visual communication and creative direction principles.              |
| Brand and Account Management | Brand management, account handling and client service.               |

### RAG Retrieval Workflow

1. A player submits a brief response or makes a request requiring professional knowledge.
2. The backend prepares a relevant retrieval query.
3. The RAG service retrieves relevant knowledge chunks.
4. Brief-linked sources receive priority where applicable.
5. Career-specific knowledge is considered next.
6. General advertising knowledge provides additional context.
7. Relevant passages are supplied to Gemini.
8. Gemini processes the request using the supplied knowledge and applicable instructions.
9. Relevant supporting references and AI interaction records are saved.

### AI Evaluation Principles

- Knowledge-base material provides professional context.
- The assessment rubric remains the scoring authority.
- AI responses must follow the expected output structure.
- Retrieved knowledge should not be fabricated.
- Supporting references should be preserved where applicable.
- AI must not independently modify critical player or economy records.

---

## Game Mechanics

### Career Development

Players develop their careers through professional assignments and performance.

Career progression is tied to the game's career structure, assessment requirements and backend-defined rules.

### Performance and Player Stats

Player performance and well-being are represented through gameplay attributes, including:

- Creativity.
- Mental health.
- Fit.

These attributes contribute to the player's overall simulation experience.

### Office Units

The fictional agency environment includes:

- BU1.
- BU2.
- BU3.
- Finance.
- Human Resources.

These units provide organisational context for the game world.

### Employment and Salary

Players receive role-based employment offers and salaries.

The economy supports salary progression, negotiation and financial transactions.

### Time and Work Scheduling

The game uses an accelerated clock and a simulated workday.

Time-sensitive activities should be calculated and validated on the server.

---

## Development Guidelines

To maintain a stable and scalable application, follow these principles:

### Code Quality

- Use TypeScript consistently.
- Keep components modular and reusable.
- Separate business logic from UI components.
- Use clear naming conventions.
- Avoid unnecessary duplication.
- Keep server-only logic out of client components.

### Backend Security

- Validate all important gameplay actions on the server.
- Apply appropriate Supabase Row Level Security policies.
- Never trust client-submitted wallet balances, salaries or assessment scores.
- Protect private credentials and server-only API routes.
- Validate ownership before accessing player-specific records.

### Database Management

- Do not make untracked production schema changes.
- Create migrations for database modifications.
- Test migrations against a separate database before production deployment.
- Preserve existing player data.
- Avoid destructive database operations without a verified backup and explicit approval.

### AI Integration

- Use Gemini for supported AI tasks only.
- Keep deterministic business rules outside AI-generated decisions.
- Validate AI responses before processing or saving them.
- Handle failed requests and empty retrieval results gracefully.
- Record relevant AI interactions for debugging and auditing.

### Game Assets

- Keep large 3D models, textures and media assets organised separately from application logic.
- Use optimised assets suitable for desktop and mobile.
- Consider CDN or object-storage delivery for larger static assets.
- Avoid hard-coding asset locations throughout the application.

---

## Testing

Testing should cover individual systems as well as the complete player experience.

### Recommended Test Areas

| Area            | What to Verify                                               |
| --------------- | ------------------------------------------------------------ |
| Authentication  | Registration, login, session handling and protected routes.  |
| Player Profiles | Player creation, retrieval and ownership validation.         |
| Career System   | Career-track selection, levels and progression rules.        |
| Brief System    | Assignment, deadlines, submissions and version handling.     |
| Assessments     | Question validation, scoring and evaluation persistence.     |
| RAG             | Retrieval priority, relevance and supporting references.     |
| AI              | Structured responses, error handling and rubric consistency. |
| Economy         | Wallet balances, transactions and purchase validation.       |
| Game Clock      | Time acceleration, scheduling and offline handling.          |
| 3D Office       | Navigation, interactions and responsive performance.         |
| Security        | RLS, server-side validation and protected credentials.       |

Run the available test scripts from `package.json`.

For example:

```bash
npm run lint
npm run test
npm run build
```

Only run commands that are defined in the project's scripts.

---

## Deployment

The intended deployment architecture separates the application hosting environment from the Supabase backend.

### Application Hosting

The Next.js application is intended to be deployed on a platform such as Vercel.

### Database and Authentication

Supabase provides:

- PostgreSQL database hosting.
- Authentication.
- Database access management.
- Relevant backend infrastructure.

### Deployment Checklist

Before deploying:

- [ ] Confirm all required environment variables.
- [ ] Verify the production Supabase project.
- [ ] Confirm database connectivity.
- [ ] Apply committed Prisma migrations.
- [ ] Confirm authentication redirects and callback URLs.
- [ ] Review Row Level Security policies.
- [ ] Verify server-side API routes.
- [ ] Confirm Gemini integration.
- [ ] Test RAG retrieval and evaluation workflows.
- [ ] Review asset hosting and CDN configuration.
- [ ] Run production build checks.
- [ ] Configure backups and monitoring.
- [ ] Test the deployed application.

Never point development migration commands at the production database.

---

## Project Status

X3M Life NG is being developed in phases.

The project has established its core database architecture, Supabase configuration, career-track knowledge bases, assessment content and RAG architecture.

The Prisma migration workflow has also been tested against a separate temporary database to verify that the committed migrations can be applied from a fresh database.

The interactive office experience and remaining gameplay systems continue to form part of the wider implementation roadmap.

The project status should be updated as features move through design, implementation, testing and production readiness.

---

## Contributing

When working on the project:

1. Understand the existing architecture before modifying files.
2. Follow the established naming conventions and code structure.
3. Avoid introducing duplicate services or business logic.
4. Make database changes through Prisma migrations.
5. Test changes before merging or deploying.
6. Document new environment variables and configuration requirements.
7. Keep sensitive information out of source control.
8. Preserve backend authority over critical game state.

---

## License

All rights reserved.

This project is developed for the X3M Life NG game experience. Unless otherwise stated, the source code, game systems, original assets and project materials may not be redistributed or commercially reused without appropriate authorisation.

\

Love, & Light!
