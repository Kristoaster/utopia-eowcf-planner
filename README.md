# Utopia Age 115 EOWCF Planner

Static GitHub Pages site for calculating end-of-war ceasefire pump timelines using Utopia in-game dates.

## What users enter

- CF end year
- CF end month
- CF end day
- Ticks to draft target from the in-game draft calculator
- Training time shown directly in-game
- Build time shown directly in-game
- Timeline type:
  - Haste only
  - Benediction → Haste

## Draft calculation

The planner calculates draft timing this way:

```text
Draft target date = CF end date - training time
Start drafting date = Draft target date - ticks to draft target
```

So if training time is 14 ticks and the in-game draft calculator says it takes 13 ticks to reach the target draft rate, drafting starts 27 ticks before CF.

## Royal Commands

The site generates a shorter default text version intended for the Throne Room Royal Commands section.

The Royal Commands output is chronological and includes a calculated start-drafting date.

## Utopia date model

- 1 tick = 1 Utopian day
- 24 days per Utopian month
- 7 months per Utopian year
- Months: January through July

## Files

- `index.html`
- `styles.css`
- `script.js`
- `assets/draft-calculator-example.png`
- `.nojekyll`

## Deploy with GitHub Pages

1. Create a GitHub repository.
2. Add these files to the repository root.
3. Commit and push to `main`.
4. In GitHub, open the repository.
5. Go to **Settings → Pages**.
6. Under **Build and deployment**, choose **Deploy from a branch**.
7. Select:
   - Branch: `main`
   - Folder: `/root`
8. Save.
