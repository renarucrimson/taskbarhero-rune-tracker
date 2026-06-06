<div align="center">
  
  # ⚡ TBH: Task Bar Hero - Rune Tracker & Optimizer
  
  <p align="center">
    <strong>Interactive progression guide, real-time stat calculator, and sequential path optimizer.</strong>
  </p>

  [![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
  [![Vite](https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E)](https://vitejs.dev/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
  [![Recharts](https://img.shields.io/badge/Recharts-22b3ba?style=for-the-badge&logo=recharts&logoColor=white)](https://recharts.org/)
  [![PWA Ready](https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](#)
</div>

<br />

**TBH: Task Bar Hero - Rune Tracker** is a single-page interactive guide and real-time progression optimizer for the game Task Bar Hero. It empowers players to plan their optimal rune network progression without wasting valuable in-game gold. 

## ✨ Features

- 🗺️ **Interactive Rune Network Map**
  - Visualize all 197 static nodes across the game's official Rune Database.
  - Pan and zoom around a responsive map styled with a premium "Modern Slate & Indigo" aesthetic.
  - Explore node connections based on strict sequential path dependencies.

- 📊 **Real-Time Stat Dashboard**
  - Computes global cumulative stats as you selectively unlock nodes.
  - Visual output powered by Recharts, splitting statistics into the 8 core categories: `Chests`, `Combat`, `Cube`, `EXP`, `Gold`, `Hero`, `Offline`, and `Slots`.

- 💾 **Build Save Manager**
  - Create and switch between multiple local progression builds.
  - Data persists automatically in local storage (perfect for tracking main accounts vs. experimental builds).
  - Import/Export functionality to easily backup or share your optimal paths with the community.
  
- 📱 **Offline First (PWA)**
  - Fully functional Progressive Web Application configuration.
  - Runs perfectly offline, allowing players to theorycraft even when disconnected.
  - Features an "Install" prompt for standalone mobile/desktop experiences.

## 🛠️ Tech Stack

- **React 18** (Functional hooks, lazy loading, error boundaries)
- **Vite** (Rapid development environment and lightning-fast builds)
- **TypeScript** (Robust type-safe state and data structures)
- **Tailwind CSS V4** (Clean, utility-first UI styling with comprehensive dark/light mode support)
- **Recharts** (Declarative radar metric dashboards)
- **VitePWA** (Service workers, manifest generation, and local edge caching)
- **Motion** (Smooth route and layout transitions)

## 🚀 Installation & Local Development

Follow these steps to run the tracker locally on your machine:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/renarucrimson/taskbarhero-rune-tracker.git
   cd taskbarhero-rune-tracker
   ```

2. **Setup environment variables:**
   Create a `.env` file in the root directory (you can copy `.env.example` if available, or just create it directly) and define the frontend URL. This depends on where you are running the app.
   ```bash
   VITE_APP_URL="http://localhost:3000"
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Navigate to `http://localhost:3000` to see the app running.

## 📦 Production Build & Deployment

To bundle the application for production deployment (such as Vercel, Netlify, Firebase Hosting, or GitHub Pages):

1. **Build the application:**
   Ensure your `.env` is configured correctly, then run:
   ```bash
   npm run build
   ```

2. **Preview the build (Optional):**
   You can preview the generated output locally by running:
   ```bash
   npm run preview
   ```

The built files will be output to the `/dist` directory. This folder contains optimized static assets suitable for immediate hosting.

## 🎯 Gameplay Strategy & Guidelines

This tracker utilizes rigid path checking built into its `RUNE_EDGES` architecture:
* Nodes can only be activated sequentially (from the root).
* Prioritizes mechanical utility in the early game (e.g., unlocking *Rune of Command* for Hero slots) before expensive flat stat upgrades.
* Be wary of massive gold trap investments directly simulated within the platform.

Enjoy optimizing your resource expenditure! Happy tracking.