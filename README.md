# Kelp

**A local garden planner** for beds, companions, and planting dates. It runs as a desktop app and keeps the garden on this computer.

The first launch opens a sample yard (a kitchen bed and an herb circle) so the screens are full before you add your own plants.

## Screens

| Screen | What you get |
|--------|----------------|
| **Yard** | A top-down plan. Resize the yard, add a bed, and drag beds into place |
| **Bed editor** | Plant a bed cell by cell. Shapes are rectangle, round, oval, rows, and tower. The inspector flags companions and spacing as you place |
| **Plants** | A catalog with sun, water, spacing, days to harvest, frost timing, pests, and companion and antagonist lists |
| **Calendar** | Sow, transplant, and harvest dates from your last and first frost |
| **Seed box** | What you have on hand, separate from what is already in a bed |
| **Tasks** | Chores with due dates. Overdue items show a count on the nav |

Settings cover feet or meters, a zone, last and first frost, and a city lookup that fills those frost dates. You can export the garden as `kelp-garden.json`, or restore the sample yard.

Saved data lives in the Electron user-data folder as `kelp-data.json`, not in this repository.

## Requirements

- [Node.js](https://nodejs.org/) 18 or newer
- npm

## Run

From the repository root:

```powershell
npm install
npm start
```

`npm start` runs the Vite dev server and opens the Electron window against it.

To open a built copy instead, double-click `Start Kelp.bat`, or:

```powershell
npm install
npm run build
npm run open
```

The batch file installs dependencies and builds `dist/` when either is missing, then launches the app.
