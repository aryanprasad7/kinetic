# ⚡ Kinetic - Cyber-Dark Workout Tracker

**Kinetic** is a premium, mobile-first Progressive Web App (PWA) gym workout tracker inspired by *Strong*. Engineered with a vibrant cyber-dark glassmorphism aesthetic, it is built to run offline in the gym using local storage and automatically synchronize to the cloud via Supabase once credentials are configured.

---

## 🚀 Key Features

*   **Collapsible Logger Sheet:** Minimize or maximize your active session like native mobile apps. Supports Warmup (`W`), Normal (`N`), Drop (`D`), and Failure (`F`) sets, along with automated rest countdown overlays and previous set placeholders.
*   **Anatomical Muscle Balance Heatmap:** Interactive, flat 2D vector outline diagram showing front and back body profiles. Aggregates completed sets over the last 7 days and colors worked regions (0 sets = transparent, 1-3 = low glow, 4-8 = kinetic cyan, 9+ = emerald green). Clicking a region automatically filters your analytics charts.
*   **Warmup Set Plate Calculator:** Calculates and appends warmup progressions (Standard 4-set or Quick 3-set protocols) based on target weights, rounded automatically to standard plate increments (5 lbs / 2.5 kg).
*   **Weekly Set Split Progress Bars:** Dynamic progress bars illustrating the exact training load percentages and total set counts logged per muscle group.
*   **Analytics & Progress Charting:** Custom responsive SVG line graphs plotting cumulative volume and estimated 1-Rep Max (1RM Epley formula) over time with hover details.
*   **Offline-Ready PWA:** Registered service worker caches assets, icons, and configurations for installability on iOS/Android and offline functionality at the gym.
*   **Hybrid Sync Storage:** Stores data locally in `localStorage` by default and falls back seamlessly. If Supabase keys are provided, it automatically loads and syncs with cloud schemas.
*   **Personalization & Profile:** Edit your profile settings (full name, username, and unit preference of lbs or kg).

---

## 🛠️ Technology Stack

*   **Core Framework:** React 19 (TypeScript)
*   **Bundler & Dev Server:** Vite 8
*   **Styling System:** Vanilla CSS 3 (Midnight palette, cybernetic neon accents, glassmorphic card overlays, and fluid animations)
*   **Database & Authentication:** Supabase Client SDK (PostgreSQL, Row-Level Security, Trigger Profile Hooks)
*   **Iconography:** Lucide React

---

## 📂 Project Structure

```text
kinetic/
├── public/                 # Static assets & PWA configuration
│   ├── muscle_body_model.png  # 2D Flat Muscular Anatomy schematic
│   ├── manifest.json       # PWA Web Manifest details
│   └── sw.js               # Service Worker for offline caching
├── sql/                    # SQL Database migrations
│   ├── 001_initial_schema.sql             # Core tables & exercises seeding
│   ├── 002_add_routine_sets.sql           # Sets structural updates
│   └── 003_add_profile_personalization.sql# Profile names & registration trigger
├── src/
│   ├── assets/             # Vector icons and images
│   ├── components/         # React Views & Overlays
│   │   ├── ActiveWorkoutSheet.tsx  # Full workout logger & Warmup Calc
│   │   ├── AnalyticsPanel.tsx      # SVG progress graphs & Weekly Splits
│   │   ├── BottomNav.tsx           # Global footer panel
│   │   ├── ExerciseLibraryPanel.tsx# Search & create exercises
│   │   ├── HistoryPanel.tsx        # Timelined workout timeline logs
│   │   ├── HomePanel.tsx           # Routines templates & consistency streak grid
│   │   ├── MuscleHeatmap.tsx       # SVG anatomical outline overlay
│   │   ├── ProfilePanel.tsx        # User auth, metadata & preferences
│   │   └── RestTimerOverlay.tsx    # Rest timer floating countdown bar
│   ├── supabaseClient.ts   # Safe Supabase instantiator (local-first fallback)
│   ├── WorkoutContext.tsx  # Central state manager, math & tick calculators
│   ├── App.tsx             # Main router
│   ├── main.tsx            # PWA registrations & boot
│   ├── index.css           # Global variables & design system tokens
│   └── App.css             # Component layout styles
```

---

## 💻 Local Development Setup

### 1. Clone & Install Dependencies
Ensure you have [Node.js](https://nodejs.org) installed, then run:
```bash
# Install packages
npm install
```

### 2. Configure Local Settings
You can test the application completely locally. Kinetic is configured to automatically load local dummy workout records so you can verify the Analytics chart, Weekly Volume splits, and Muscle Heatmap immediately.

If you wish to configure Supabase cloud sync, create a `.env` file in the root of the project:
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Run the Development Server
```bash
npm run dev
```
Open the local URL (typically `http://localhost:5173`) in your browser. Open Inspect Mode (F12) to simulate mobile viewports (e.g., iPhone SE/14).

### 4. Build for Production
To verify type-safety and compile optimized production bundles:
```bash
npm run build
```
The static files will be emitted to the `/dist` folder.

---

## ☁️ Supabase Cloud Configuration

To enable user logins and data backup:
1.  Create a free project at [Supabase](https://supabase.com).
2.  Open your project's **SQL Editor** in the Supabase Dashboard.
3.  Paste and run the contents of [sql/001_initial_schema.sql](file:///Users/aryanprasad/Projects/kinetic/sql/001_initial_schema.sql), [sql/002_add_routine_sets.sql](file:///Users/aryanprasad/Projects/kinetic/sql/002_add_routine_sets.sql), and [sql/003_add_profile_personalization.sql](file:///Users/aryanprasad/Projects/kinetic/sql/003_add_profile_personalization.sql).
4.  Copy your API keys from **Project Settings -> API** and add them to your local `.env` file.
5.  Kinetic will automatically pick up the keys, replace the local fallback data engine, and enable the Email/Password authentication forms on the Profile tab!
