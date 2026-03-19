"use client";

// ─── Imports ───────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Familjen_Grotesk } from "next/font/google";

// ─── Font ──────────────────────────────────────────────────────────────────
const timothyGrotesk = Familjen_Grotesk({ subsets: ["latin"] });

// ─── AlphaVantage API key (set in .env.local) ──────────────────────────────
const ALPHAVANTAGE_API_KEY = process.env.NEXT_PUBLIC_ALPHA_VANTAGE_KEY;

// ─── Logo.Dev API key (set in .env.local) ──────────────────────────────
const LOGODEV_API_KEY = process.env.NEXT_PUBLIC_LOGO_DEV_PUBLISHABLE_KEY;


// ─── Stock list displayed on the homepage ──────────────────────────────────
const STOCKS = [
  { symbol: "AAPL", name: "Apple Inc." },
  { symbol: "MSFT", name: "Microsoft Corp." },
  { symbol: "NVDA", name: "NVIDIA Corp." },
  { symbol: "GOOGL", name: "Alphabet Inc." },
  { symbol: "AMZN", name: "Amazon.com Inc." },
  { symbol: "META", name: "Meta Platforms" },
  { symbol: "TSLA", name: "Tesla Inc." },
  { symbol: "AMD", name: "Advanced Micro Devices" },
  { symbol: "NFLX", name: "Netflix Inc." },
  { symbol: "INTC", name: "Intel Corp." },
  { symbol: "UBER", name: "Uber Technologies" },
  { symbol: "COIN", name: "Coinbase Global" },
  { symbol: "SPOT", name: "Spotify Technology" },
  { symbol: "HOOD", name: "Robinhood Markets" },
  { symbol: "PLTR", name: "Palantir Technologies" },
  { symbol: "IBM", name: "International Business Machines" },
];

// ─── Main Component ─────────────────────────────────────────────────────────
export default function HomePage() {
  const router = useRouter();
  const [quotes, setQuotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [fetched, setFetched] = useState(0);

  // ─── Fetch all stock quotes from AlphaVantage on page load ───────────────
  useEffect(() => {

    // Fetches quotes one at a time with a delay to respect API rate limits
    let cancelled = false;

    async function fetchAll() {
      setLoading(true);
      const results = {};

      for (let i = 0; i < STOCKS.length; i++) {
        if (cancelled) break;
        const { symbol } = STOCKS[i];
        try {
          const res = await fetch(
            `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${ALPHAVANTAGE_API_KEY}`
          );
          const data = await res.json();
          const q = data["Global Quote"];
          if (q && q["05. price"]) {
            results[symbol] = {
              price: parseFloat(q["05. price"]).toFixed(2),
              change: parseFloat(q["09. change"]).toFixed(2),
              changePercent: q["10. change percent"]?.replace("%", "") ?? "0",
              volume: parseInt(q["06. volume"]).toLocaleString(),
            };
          }
          setFetched((n) => n + 1);
        } catch {
          // silently skip failed fetches
        }
        if (i < STOCKS.length - 1) await sleep(1200);
      }

      if (!cancelled) {
        setQuotes(results);
        setLoading(false);
      }
    }

    fetchAll();
    return () => { cancelled = true; };
  }, []);

  // ─── Progress bar percentage ────────────────────────────────────────────
  const progress = Math.round((fetched / STOCKS.length) * 100);

  // ─── Render ─────────────────────────────────────────────────────────────
  return (
    <main style={styles.main}>

      {/* Header */}
      <header style={styles.header}>
        <div>
          <span><Image src="/tensor_market.svg" alt="TensorMarket" width={250} height={50} /></span>
          <div>
            <p style={styles.headerSub}>Stocks App in NextJS by Jhonatan Perez</p>
          </div>
        </div>
        <div style={styles.headerRight}>
          <span style={styles.dot} />
          <span style={styles.liveText}>
            {loading ? `Loading ${fetched}/${STOCKS.length}` : "Live"}
          </span>
        </div>
      </header>

      {/* Loading progress bar */}
      {loading && fetched < STOCKS.length && (
        <div style={styles.progressBar}>
          <div style={{ ...styles.progressFill, width: `${progress}%` }} />
        </div>
      )}

      {/* Stock cards grid */}
      <div style={styles.grid}>
        {STOCKS.map((stock) => {
          const q = quotes[stock.symbol];

          // Green if price went up, red if down, gray if no data yet
          const isUp = q ? parseFloat(q.change) >= 0 : null;
          const accent = isUp === null ? "#888" : isUp ? "#0ce2f2ff" : "rgb(242, 12, 108)";

          return (
            <div
              key={stock.symbol}
              style={{ ...styles.card, borderTopColor: accent }}
              onClick={() => router.push(`/stock/${stock.symbol}`)}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#1b1b48";
                e.currentTarget.style.borderColor = accent;
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "#00001a";
                e.currentTarget.style.borderColor = "#2a2a3e";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              {/* Company logo + symbol + name */}
              <div style={styles.cardTop}>
                <img
                  src={`https://img.logo.dev/${getLogoUrl(stock.symbol)}?token=${LOGODEV_API_KEY}`}
                  alt={`${getLogoUrl(stock.symbol)} logo`}
                  style={styles.logo}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                    (e.currentTarget.nextSibling).style.display = "flex";
                  }}
                />
                <div style={{ ...styles.logoFallback, display: "none" }}>
                  {stock.symbol[0]}
                </div>
                <div style={styles.cardMeta}>
                  <span style={styles.symbol}>{stock.symbol}</span>
                  <span style={styles.name}>{stock.name}</span>
                </div>
              </div>

              {/* Price, change, and volume — or skeleton if still loading */}
              {q ? (
                <div style={styles.cardBottom}>
                  <span style={styles.price}>${q.price}</span>
                  <span style={{ ...styles.change, color: accent }}>
                    {isUp ? "▲" : "▼"} {Math.abs(q.change)} ({parseFloat(q.changePercent).toFixed(2)}%)
                  </span>
                  <span style={styles.volume}>Vol: {q.volume}</span>
                </div>
              ) : (
                <div style={styles.cardBottom}>
                  <span style={styles.skeleton} />
                  <span style={{ ...styles.skeleton, width: "60%" }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}

// ─── Helper: delays execution to avoid hitting API rate limits ──────────────
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ─── Helper: maps stock symbol to company domain for logo lookup ────────────
function getLogoUrl(symbol) {
  const map = {
    AAPL: "apple.com", MSFT: "microsoft.com", NVDA: "nvidia.com",
    GOOGL: "google.com", AMZN: "amazon.com", META: "meta.com",
    TSLA: "tesla.com", AMD: "amd.com", NFLX: "netflix.com",
    INTC: "intel.com", UBER: "uber.com", COIN: "coinbase.com",
    SPOT: "spotify.com", HOOD: "robinhood.com", PLTR: "palantir.com", IBM: "ibm.com",
  };
  return map[symbol] ?? "example.com";
}

// ─── Styles ─────────────────────────────────────────────────────────────────
const styles = {
  main: {
    minHeight: "100vh",
    background: "#00001a",
    padding: "0 0 3rem",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "1.5rem 2rem",
    borderBottom: "1px solid #1e1e30",
    marginBottom: "2rem",
  },
  logoArea: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  logoMark: {
    background: "#5865f2",
    color: "#fff",
    fontWeight: "700",
    fontSize: "13px",
    padding: "6px 10px",
    borderRadius: "6px",
    letterSpacing: "1px",
  },
  headerTitle: {
    fontFamily: timothyGrotesk.style.fontFamily,
    margin: 0,
    fontSize: "14px",
    fontWeight: "600",
    color: "#e8e8f0",
    letterSpacing: "0.5px",
  },
  headerSub: {
    fontFamily: timothyGrotesk.style.fontFamily,
    margin: 14,
    fontSize: "14px",
    color: "#ffffff",
    letterSpacing: "2px",
  },
  headerRight: {
    fontFamily: timothyGrotesk.style.fontFamily,
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  dot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    background: "#0ce2f2ff",
    display: "inline-block",
    boxShadow: "0 0 6px #22c55e88",
  },
  liveText: {
    fontFamily: timothyGrotesk.style.fontFamily,
    fontSize: "14px",
    color: "#ffffff",
    letterSpacing: "0.5px",
  },
  progressBar: {
    height: "2px",
    background: "#1a1a2e",
    margin: "-1.5rem 2rem 2rem",
    borderRadius: "2px",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    background: "#0ce2f2ff",
    transition: "width 0.4s ease",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
    gap: "1rem",
    padding: "0 2rem",
  },
  card: {
    background: "#0f0f31",
    border: "1px solid #2a2a3e",
    borderTop: "2px solid #888",
    borderRadius: "10px",
    padding: "1rem",
    cursor: "pointer",
    transition: "all 0.18s ease",
  },
  cardTop: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "0.75rem",
  },
  logo: {
    width: "38px",
    height: "38px",
    borderRadius: "4px",
    objectFit: "contain",
    background: "#fff",
    padding: "2px",
    flexShrink: 0,
  },
  logoFallback: {
    fontFamily: timothyGrotesk.style.fontFamily,
    width: "28px",
    height: "28px",
    borderRadius: "6px",
    background: "#2a2a3e",
    color: "#aaa",
    fontSize: "13px",
    fontWeight: "600",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  cardMeta: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    overflow: "hidden",
  },
  symbol: {
    fontFamily: timothyGrotesk.style.fontFamily,
    fontSize: "16px",
    fontWeight: "500",
    color: "#e8e8f0",
    letterSpacing: "0.5px",
  },
  name: {
    fontFamily: timothyGrotesk.style.fontFamily,
    fontSize: "14px",
    fontWeight: "400",
    color: "#555570",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  cardBottom: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  price: {
    fontSize: "20px",
    fontWeight: "700",
    color: "#e8e8f0",
    letterSpacing: "0.5px",
  },
  change: {
    fontSize: "12px",
    fontWeight: "500",
  },
  volume: {
    fontSize: "10px",
    color: "#444458",
    marginTop: "2px",
  },
  skeleton: {
    display: "block",
    height: "16px",
    width: "80%",
    background: "#1a1a2e",
    borderRadius: "4px",
    animation: "pulse 1.5s infinite",
  },
};
