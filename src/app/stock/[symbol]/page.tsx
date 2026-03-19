"use client";

// ─── Imports ───────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Familjen_Grotesk } from "next/font/google";

// ─── Font ──────────────────────────────────────────────────────────────────
const timothyGrotesk = Familjen_Grotesk({ subsets: ["latin"] });

// ─── API Keys (set in .env.local) ──────────────────────────────────────────
const ALPHAVANTAGE_API_KEY = process.env.NEXT_PUBLIC_ALPHA_VANTAGE_KEY;
const LOGODEV_API_KEY = process.env.NEXT_PUBLIC_LOGO_DEV_PUBLISHABLE_KEY;

// ─── Maps stock symbol to company domain for logo lookup ───────────────────
const LOGO_MAP = {
  AAPL: "apple.com", MSFT: "microsoft.com", NVDA: "nvidia.com",
  GOOGL: "google.com", AMZN: "amazon.com", META: "meta.com",
  TSLA: "tesla.com", AMD: "amd.com", NFLX: "netflix.com",
  INTC: "intel.com", UBER: "uber.com", COIN: "coinbase.com",
  SPOT: "spotify.com", HOOD: "robinhood.com", PLTR: "palantir.com", IBM: "ibm.com",
};

// ─── Helper: returns "N/A" if value is missing or empty ────────────────────
function na(value) {
  return value && value !== "None" && value !== "" ? value : "N/A";
}

// ─── Helper: formats large market cap numbers into readable format ──────────
function formatMarketCap(value) {
  if (!value || value === "None") return "N/A";
  const num = parseFloat(value);
  if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
  if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
  return `$${num.toLocaleString()}`;
}

// ─── Main Component ─────────────────────────────────────────────────────────
export default function StockDetailPage() {
  const { symbol } = useParams();
  const router = useRouter();
  const [overview, setOverview] = useState(null);
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [logoError, setLogoError] = useState(false);

  // ─── Fetch company overview and price history from AlphaVantage ──────────
  useEffect(() => {

    if (!symbol) return;

    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        // Fetch both overview and price history at the same time
        const [overviewRes, pricesRes] = await Promise.all([
          fetch(`https://www.alphavantage.co/query?function=OVERVIEW&symbol=${symbol}&apikey=${ALPHAVANTAGE_API_KEY}`),
          fetch(`https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${symbol}&outputsize=compact&apikey=${ALPHAVANTAGE_API_KEY}`),
        ]);

        const overviewData = await overviewRes.json();
        const pricesData = await pricesRes.json();

        // Check for rate limit message from API
        if (overviewData.Information || pricesData.Information) {
          setError("API rate limit reached. Please wait and try again.");
          setLoading(false);
          return;
        }

        setOverview(overviewData);

        // Calculate percentage change from previous day for each price entry
        const timeSeries = pricesData["Time Series (Daily)"];
        if (timeSeries) {
          const entries = Object.entries(timeSeries)
            .slice(0, 30)
            .map(([date, vals], index, arr) => {
              const close = parseFloat(vals["4. close"]);
              const prevClose = index < arr.length - 1
                ? parseFloat(arr[index + 1][1]["4. close"])
                : null;
              const pctChange = prevClose
                ? (((close - prevClose) / prevClose) * 100).toFixed(2)
                : null;
              return {
                date,
                close: close.toFixed(2),
                volume: parseInt(vals["5. volume"]).toLocaleString(),
                pctChange,
              };
            });
          setPrices(entries);
        }
      } catch {
        setError("Failed to load stock data. Please try again.");
      }
      setLoading(false);
    }

    fetchData();
  }, [symbol]);

  // ─── Build logo URL from LOGO_MAP ──────────────────────────────────────
  const logoUrl = LOGO_MAP[symbol as string]
    ? `https://img.logo.dev/${LOGO_MAP[symbol as string]}?token=${LOGODEV_API_KEY}`
    : null;

  // ─── Render ─────────────────────────────────────────────────────────────
  return (
    <main style={s.main}>

      {/* Back button */}
      <button style={s.backBtn} onClick={() => router.push("/")}>
        ← Back to Market
      </button>

      {/* Loading spinner */}
      {loading && (
        <div style={s.center}>
          <div style={s.spinner} />
          <p style={s.loadingText}>Loading {symbol}...</p>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div style={s.errorBox}>
          <p style={s.errorText}>{error}</p>
        </div>
      )}

      {/* Main content — only shows when data is loaded */}
      {!loading && !error && overview && (
        <>
          {/* Company header: logo + name + badges */}
          <div style={s.companyHeader}>
            <div style={s.logoWrap}>
              {logoUrl && !logoError ? (
                <img
                  src={logoUrl}
                  alt={symbol}
                  style={s.logo}
                  onError={() => setLogoError(true)}
                />
              ) : (
                <div style={s.logoFallback}>{symbol?.[0]}</div>
              )}
            </div>
            <div>
              <h1 style={s.companyName}>{na(overview.Name)}</h1>
              <p style={s.companyMeta}>
                <span style={s.badge}>{na(overview.Symbol)}</span>
                <span style={s.badge}>{na(overview.Exchange)}</span>
                <span style={s.badge}>{na(overview.AssetType)}</span>
              </p>
            </div>
          </div>

          {/* Info cards: sector, industry, market cap, exchange */}
          <div style={s.infoGrid}>
            {[
              { label: "Sector", value: na(overview.Sector) },
              { label: "Industry", value: na(overview.Industry) },
              { label: "Market Cap", value: formatMarketCap(overview.MarketCapitalization) },
              { label: "Exchange", value: na(overview.Exchange) },
            ].map(({ label, value }) => (
              <div key={label} style={s.infoCard}>
                <p style={s.infoLabel}>{label}</p>
                <p style={s.infoValue}>{value}</p>
              </div>
            ))}
          </div>

          {/* Company description */}
          {overview.Description && overview.Description !== "None" && (
            <div style={s.descBox}>
              <p style={s.descLabel}>About</p>
              <p style={s.descText}>{overview.Description}</p>
            </div>
          )}

          {/* Price history table */}
          <div style={s.tableSection}>
            <h2 style={s.tableTitle}>Price History · Last 30 Days</h2>
            <div style={s.tableWrap}>
              <table style={s.table}>
                <thead>
                  <tr>
                    {["Date", "Close Price", "Volume", "Change"].map((h) => (
                      <th key={h} style={s.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {prices.map((row, i) => {
                    // Green if up, red if down, gray if no previous data
                    const isUp = row.pctChange !== null && parseFloat(row.pctChange) >= 0;
                    const changeColor = row.pctChange === null ? "#555570" : isUp ? "#0ce2f2ff" : "rgb(242, 12, 108)";

                    return (
                      <tr
                        key={row.date}
                        style={{ background: i % 2 === 0 ? "#0f0f31" : "#0a0a28" }}
                        onMouseEnter={(e) => e.currentTarget.style.background = "#1b1b48"}
                        onMouseLeave={(e) => e.currentTarget.style.background = i % 2 === 0 ? "#0f0f31" : "#0a0a28"}
                      >
                        <td style={s.td}>{row.date}</td>
                        <td style={{ ...s.td, fontWeight: "600", color: "#e8e8f0" }}>${row.close}</td>
                        <td style={{ ...s.td, color: "#666680" }}>{row.volume}</td>
                        <td style={{ ...s.td, color: changeColor, fontWeight: "500" }}>
                          {row.pctChange === null
                            ? "N/A"
                            : `${isUp ? "▲" : "▼"} ${Math.abs(row.pctChange)}%`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Spinner animation keyframe */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </main>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────
const s = {
  main: {
    minHeight: "100vh",
    background: "#00001a",
    padding: "2rem",
    color: "#e8e8f0",
  },
  backBtn: {
    fontFamily: timothyGrotesk.style.fontFamily,
    background: "transparent",
    border: "1px solid #2a2a3e",
    color: "#888",
    padding: "8px 16px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "13px",
    marginBottom: "2rem",
    display: "block",
  },
  center: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    paddingTop: "5rem",
    gap: "1rem",
  },
  spinner: {
    width: "36px",
    height: "36px",
    border: "3px solid #1a1a2e",
    borderTop: "3px solid #0ce2f2ff",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
  loadingText: {
    color: "#555570",
    fontSize: "14px",
    margin: 0,
  },
  errorBox: {
    background: "#1a0a0a",
    border: "1px solid #3a1a1a",
    borderRadius: "10px",
    padding: "1.5rem",
    maxWidth: "500px",
  },
  errorText: {
    color: "#ef4444",
    margin: 0,
    fontSize: "14px",
  },
  companyHeader: {
    fontFamily: timothyGrotesk.style.fontFamily,
    fontSize: "16px",
    fontWeight: "500",
    display: "flex",
    alignItems: "center",
    gap: "1.25rem",
    marginBottom: "2rem",
  },
  logoWrap: {
    flexShrink: 0,
  },
  logo: {
    width: "56px",
    height: "56px",
    borderRadius: "10px",
    objectFit: "contain",
    background: "#fff",
    padding: "4px",
  },
  logoFallback: {
    width: "56px",
    height: "56px",
    borderRadius: "10px",
    background: "#1a1a2e",
    color: "#aaa",
    fontSize: "20px",
    fontWeight: "700",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  companyName: {
    margin: "0 0 8px",
    fontSize: "24px",
    fontWeight: "700",
    color: "#e8e8f0",
  },
  companyMeta: {
    fontFamily: timothyGrotesk.style.fontFamily,
    fontSize: "14px",
    fontWeight: "400",
    margin: 0,
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },
  badge: {
    background: "#1a1a2e",
    border: "1px solid #2a2a3e",
    color: "#888",
    fontSize: "11px",
    padding: "3px 10px",
    borderRadius: "20px",
    letterSpacing: "0.5px",
  },
  infoGrid: {
    fontFamily: timothyGrotesk.style.fontFamily,
    fontSize: "14px",
    fontWeight: "400",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
    gap: "1rem",
    marginBottom: "1.5rem",
  },
  infoCard: {
    background: "#0f0f31",
    border: "1px solid #1e1e30",
    borderRadius: "10px",
    padding: "1rem",
  },
  infoLabel: {
    margin: "0 0 6px",
    fontSize: "11px",
    color: "#555570",
    textTransform: "uppercase",
    letterSpacing: "0.8px",
  },
  infoValue: {
    margin: 0,
    fontSize: "15px",
    fontWeight: "600",
    color: "#e8e8f0",
  },
  descBox: {
    background: "#0f0f31",
    border: "1px solid #1e1e30",
    borderRadius: "10px",
    padding: "1.25rem",
    marginBottom: "2rem",
  },
  descLabel: {
    margin: "0 0 8px",
    fontSize: "11px",
    color: "#555570",
    textTransform: "uppercase",
    letterSpacing: "0.8px",
  },
  descText: {
    margin: 0,
    fontSize: "14px",
    color: "#888",
    lineHeight: "1.7",
  },
  tableSection: {
    marginTop: "1rem",
  },
  tableTitle: {
    fontFamily: timothyGrotesk.style.fontFamily,
    fontSize: "16px",
    fontWeight: "600",
    color: "#e8e8f0",
    marginBottom: "1rem",
  },
  tableWrap: {
    overflowX: "auto",
    borderRadius: "10px",
    border: "1px solid #1e1e30",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "13px",
  },
  th: {
    padding: "12px 16px",
    textAlign: "left",
    background: "#0a0a1f",
    color: "#555570",
    fontWeight: "500",
    fontSize: "11px",
    textTransform: "uppercase",
    letterSpacing: "0.8px",
    borderBottom: "1px solid #1e1e30",
  },
  td: {
    padding: "10px 16px",
    color: "#aaa",
    borderBottom: "1px solid #12121e",
    transition: "background 0.15s",
  },
};
