# TensorMarket — Stock Market App

A stock market dashboard built with Next.js for the TensorWave Software Engineering internship code challenge.

![TensorMarket_Jhonatan_Perez](https://github.com/user-attachments/assets/6b790c5b-c937-40d7-85c8-07308ea96aea)

## Features

- Displays 16 stocks on the homepage in a responsive card grid
- Color-coded cards — (tensorwave) cyan for gains, red for losses
- Click any stock to view its detail page
- Detail page shows company overview, sector, industry, market cap, and description
- 30-day price history table with close price, volume, and daily percentage change
- Company logos via Logo.dev with letter fallback if unavailable
- Loading progress bar and spinner animations
- Handles missing data gracefully with N/A fallbacks
- API rate limit error handling

## Tech Stack

- Next.js 14 (App Router)
- TypeScript
- AlphaVantage API (stock data)
- Logo.dev API (company logos)

## Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env.local` file in the root of the project:
   ```
   NEXT_PUBLIC_ALPHA_VANTAGE_KEY=your_alphavantage_key
   NEXT_PUBLIC_LOGO_DEV_PUBLISHABLE_KEY=your_logodev_key
   ```
4. Run the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000)

## API Keys

- **AlphaVantage** — Free key at [alphavantage.co](https://www.alphavantage.co/support/#api-key)
- **Logo.dev** — Free key at [logo.dev](https://logo.dev)
  - Optional — the app falls back to the stock symbol's first letter if a logo can't be loaded.

## Project Structure

```
app/
  page.tsx              # Homepage — stock card grid
  stock/
    [symbol]/
      page.tsx          # Detail page — company overview + price history
```

## Notes

- The free AlphaVantage tier supports 25 API calls per day. Loading all 16 stocks uses 16 of those calls.
- Requests are staggered 1.2 seconds apart to avoid hitting the 5/minute rate limit.
- All company data displays "N/A" if the field is unavailable from the API.

---

Built by Jhonatan Pérez
