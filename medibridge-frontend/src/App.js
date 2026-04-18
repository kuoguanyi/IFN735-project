import { useState, useRef, useEffect } from "react";
import axios from "axios";

const API = "http://127.0.0.1:8000";
const T = "#1D9E75";
const TL = "#E1F5EE";
const TD = "#0F6E56";

const SUGGESTED = [
  "What does OSHC cover?",
  "How do I find a bulk-billing GP?",
  "What is a gap fee?",
  "Do I need a referral for a specialist?",
];

const MBS_ITEMS = [
  { code: "23", desc: "GP consult — short (<10 min)", fee: 39.1 },
  { code: "36", desc: "GP consult — standard (20–39 min)", fee: 82.9 },
  { code: "44", desc: "GP consult — extended (>40 min)", fee: 122.15 },
  { code: "104", desc: "Specialist — initial consult", fee: 290.0 },
  { code: "105", desc: "Specialist — follow-up", fee: 145.0 },
  { code: "65070", desc: "Pathology — full blood count", fee: 28.5 },
  { code: "55054", desc: "Radiology — chest X-ray", fee: 65.0 },
];

const OSHC_PROVIDERS = [
  "Medibank",
  "Bupa",
  "Allianz Care",
  "AHM",
  "NIB",
  "CBHS",
  "Not sure",
];

// ── Styles ────────────────────────────────────────────────────────────────────
const s = {
  app: {
    fontFamily: "system-ui, sans-serif",
    maxWidth: 720,
    margin: "0 auto",
    padding: "0 16px 40px",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "18px 0 14px",
    borderBottom: "1px solid #e5e7eb",
  },
  logo: {
    width: 36,
    height: 36,
    background: T,
    borderRadius: 9,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  tabs: {
    display: "flex",
    borderBottom: "1px solid #e5e7eb",
    marginBottom: 20,
  },
  tab: (active) => ({
    flex: 1,
    padding: "11px 6px",
    background: "transparent",
    border: "none",
    borderBottom: active ? `2px solid ${T}` : "2px solid transparent",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: active ? 600 : 400,
    color: active ? T : "#6b7280",
    marginBottom: -1,
  }),
  card: {
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    padding: "12px 16px",
    marginBottom: 10,
  },
  input: {
    width: "100%",
    padding: "9px 12px",
    borderRadius: 8,
    border: "1px solid #d1d5db",
    fontSize: 14,
    outline: "none",
    boxSizing: "border-box",
  },
  btn: (color) => ({
    padding: "9px 18px",
    background: color || T,
    color: "#fff",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 500,
  }),
  pill: (active) => ({
    fontSize: 12,
    padding: "5px 13px",
    borderRadius: 20,
    cursor: "pointer",
    background: active ? T : "#f3f4f6",
    color: active ? "#fff" : "#6b7280",
    border: active ? `1px solid ${T}` : "1px solid #e5e7eb",
    fontWeight: active ? 500 : 400,
  }),
  badge: (type) => {
    const map = {
      bulk: { bg: TL, c: TD },
      private: { bg: "#FAEEDA", c: "#854F0B" },
      mixed: { bg: "#E6F1FB", c: "#185FA5" },
    };
    const m = map[type] || map.mixed;
    return {
      background: m.bg,
      color: m.c,
      fontSize: 11,
      fontWeight: 500,
      padding: "3px 9px",
      borderRadius: 12,
    };
  },
  label: { fontSize: 13, color: "#6b7280", display: "block", marginBottom: 5 },
  row: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 14,
    marginBottom: 7,
  },
  select: {
    width: "100%",
    padding: "9px 12px",
    borderRadius: 8,
    border: "1px solid #d1d5db",
    fontSize: 14,
    outline: "none",
  },
};

// ── Chat Tab ──────────────────────────────────────────────────────────────────
function ChatTab() {
  const [msgs, setMsgs] = useState([
    {
      role: "assistant",
      content:
        "Hi! I'm MediBridge, your healthcare navigator for Australia.\n\nI can help you understand OSHC coverage, find bulk-billing GPs, or estimate out-of-pocket costs. What do you need help with?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, loading]);

  async function send() {
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput("");
    const next = [...msgs, { role: "user", content: text }];
    setMsgs(next);
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/chat`, { messages: next });
      setMsgs((p) => [...p, { role: "assistant", content: res.data.reply }]);
    } catch {
      setMsgs((p) => [
        ...p,
        {
          role: "assistant",
          content:
            "Sorry, couldn't connect to the server. Make sure the backend is running.",
        },
      ]);
    }
    setLoading(false);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: 500 }}>
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          paddingBottom: 8,
        }}
      >
        {msgs.map((m, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              justifyContent: m.role === "user" ? "flex-end" : "flex-start",
            }}
          >
            <div
              style={{
                maxWidth: "78%",
                padding: "10px 14px",
                background: m.role === "user" ? T : "#f3f4f6",
                color: m.role === "user" ? "#fff" : "#111",
                borderRadius:
                  m.role === "user"
                    ? "18px 18px 4px 18px"
                    : "18px 18px 18px 4px",
                fontSize: 14,
                lineHeight: 1.65,
                whiteSpace: "pre-wrap",
              }}
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: "flex" }}>
            <div
              style={{
                background: "#f3f4f6",
                borderRadius: "18px 18px 18px 4px",
                padding: "12px 16px",
                fontSize: 20,
                letterSpacing: 4,
              }}
            >
              <span style={{ animation: "pulse 1s infinite" }}>···</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      {msgs.length === 1 && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 7,
            padding: "8px 0",
          }}
        >
          {SUGGESTED.map((s, i) => (
            <button
              key={i}
              onClick={() => setInput(s)}
              style={{
                fontSize: 12,
                padding: "6px 12px",
                borderRadius: 20,
                border: `1px solid ${T}`,
                background: TL,
                color: TD,
                cursor: "pointer",
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      <div
        style={{
          display: "flex",
          gap: 8,
          paddingTop: 10,
          borderTop: "1px solid #e5e7eb",
        }}
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Ask about OSHC, GPs, costs, referrals..."
          rows={2}
          style={{ ...s.input, flex: 1, resize: "none", lineHeight: 1.5 }}
        />
        <button
          onClick={send}
          disabled={!input.trim() || loading}
          style={{
            ...s.btn(),
            fontSize: 22,
            opacity: !input.trim() || loading ? 0.4 : 1,
            flexShrink: 0,
          }}
        >
          ↑
        </button>
      </div>
    </div>
  );
}

// ── Clinic Finder Tab ─────────────────────────────────────────────────────────
function ClinicsTab() {
  const [clinics, setClinics] = useState([]);
  const [billing, setBilling] = useState("all");
  const [type, setType] = useState("all");
  const [suburb, setSuburb] = useState("");
  const [loading, setLoading] = useState(false);

  async function search() {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/api/clinics`, {
        params: { billing, type, suburb },
      });
      setClinics(res.data);
    } catch {
      setClinics([]);
    }
    setLoading(false);
  }

  useEffect(() => {
    search();
  }, [billing, type]);

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input
          value={suburb}
          onChange={(e) => setSuburb(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
          placeholder="Search suburb or clinic name..."
          style={{ ...s.input, flex: 1 }}
        />
        <button onClick={search} style={s.btn()}>
          Search
        </button>
      </div>
      <div
        style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}
      >
        {["all", "bulk", "mixed", "private"].map((v) => (
          <button
            key={v}
            onClick={() => setBilling(v)}
            style={s.pill(billing === v)}
          >
            {v === "all"
              ? "All billing"
              : v.charAt(0).toUpperCase() + v.slice(1)}
          </button>
        ))}
        <span style={{ width: 1, background: "#e5e7eb", margin: "0 4px" }} />
        {["all", "GP", "Specialist"].map((v) => (
          <button key={v} onClick={() => setType(v)} style={s.pill(type === v)}>
            {v === "all" ? "All types" : v}
          </button>
        ))}
      </div>
      {loading ? (
        <p style={{ textAlign: "center", color: "#6b7280" }}>Loading...</p>
      ) : clinics.length === 0 ? (
        <p style={{ textAlign: "center", color: "#6b7280", padding: 32 }}>
          No clinics found.
        </p>
      ) : (
        clinics.map((c) => (
          <div key={c.id} style={s.card}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: 8,
              }}
            >
              <div>
                <p style={{ fontWeight: 600, fontSize: 15, margin: 0 }}>
                  {c.name}
                </p>
                <p
                  style={{ fontSize: 13, color: "#6b7280", margin: "2px 0 0" }}
                >
                  {c.suburb}
                  {c.distance_km ? ` · ${c.distance_km} km` : ""}
                </p>
              </div>
              <div style={{ display: "flex", gap: 5 }}>
                <span style={s.badge(c.billing)}>
                  {c.billing === "bulk"
                    ? "Bulk billing"
                    : c.billing === "private"
                    ? "Private"
                    : "Mixed"}
                </span>
                <span
                  style={{
                    ...s.badge("mixed"),
                    background: "#f3f4f6",
                    color: "#374151",
                  }}
                >
                  {c.type}
                </span>
              </div>
            </div>
            <div
              style={{
                fontSize: 13,
                color: "#6b7280",
                display: "grid",
                gridTemplateColumns: "80px 1fr",
                gap: "3px 8px",
              }}
            >
              <span style={{ fontWeight: 500 }}>Address</span>
              <span>{c.address}</span>
              {c.phone && (
                <>
                  <span style={{ fontWeight: 500 }}>Phone</span>
                  <span>{c.phone}</span>
                </>
              )}
              {c.hours && (
                <>
                  <span style={{ fontWeight: 500 }}>Hours</span>
                  <span>{c.hours}</span>
                </>
              )}
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                c.name + " " + c.address
              )}`}
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: 12,
                color: T,
                textDecoration: "none",
                display: "inline-block",
                marginTop: 8,
              }}
            >
              View on Google Maps →
            </a>
          </div>
        ))
      )}
      <p style={{ fontSize: 11, color: "#9ca3af", marginTop: 8 }}>
        Mock data for demo. Production will use HealthDirect Australia API.
      </p>
    </div>
  );
}

// ── Cost Calculator Tab ───────────────────────────────────────────────────────
function CostTab() {
  const [mbsCode, setMbsCode] = useState("36");
  const [provider, setProvider] = useState("Medibank");
  const [customFee, setCustomFee] = useState("");
  const [isBulk, setIsBulk] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function calculate() {
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/cost`, {
        mbs_item_code: mbsCode,
        oshc_provider: provider,
        clinic_fee: customFee ? parseFloat(customFee) : null,
        bulk_billed: isBulk,
      });
      setResult(res.data);
    } catch {
      setResult(null);
    }
    setLoading(false);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        <label style={s.label}>Type of visit (MBS item)</label>
        <select
          value={mbsCode}
          onChange={(e) => setMbsCode(e.target.value)}
          style={s.select}
        >
          {MBS_ITEMS.map((m) => (
            <option key={m.code} value={m.code}>
              {m.desc} (#{m.code})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label style={s.label}>Your OSHC provider</label>
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value)}
          style={s.select}
        >
          {OSHC_PROVIDERS.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>
      <div>
        <label style={s.label}>Clinic's actual fee (optional)</label>
        <input
          type="number"
          value={customFee}
          onChange={(e) => setCustomFee(e.target.value)}
          placeholder={`Leave blank to use MBS schedule fee`}
          style={s.input}
        />
      </div>
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: 9,
          cursor: "pointer",
          fontSize: 14,
        }}
      >
        <input
          type="checkbox"
          checked={isBulk}
          onChange={(e) => setIsBulk(e.target.checked)}
          style={{ width: 16, height: 16, accentColor: T }}
        />
        This clinic bulk-bills (no out-of-pocket cost)
      </label>
      <button onClick={calculate} disabled={loading} style={s.btn()}>
        {loading ? "Calculating..." : "Calculate Gap Fee"}
      </button>
      {result && (
        <div
          style={{
            background: "#f9fafb",
            borderRadius: 12,
            padding: 16,
            border: "1px solid #e5e7eb",
          }}
        >
          <p style={{ fontWeight: 600, fontSize: 14, margin: "0 0 12px" }}>
            Estimated cost breakdown
          </p>
          {[
            { label: "Clinic fee", val: `$${result.clinic_fee.toFixed(2)}` },
            {
              label: "Less: MBS rebate",
              val: `−$${result.mbs_rebate.toFixed(2)}`,
              muted: true,
            },
            {
              label: `Less: OSHC cover (${
                result.is_bulk_billed ? "bulk billed" : provider
              })`,
              val: result.is_bulk_billed
                ? "Bulk billed"
                : `−$${result.oshc_coverage.toFixed(2)}`,
              muted: true,
            },
          ].map((r, i) => (
            <div key={i} style={s.row}>
              <span style={{ color: r.muted ? "#6b7280" : "#111" }}>
                {r.label}
              </span>
              <span style={{ color: r.muted ? "#6b7280" : "#111" }}>
                {r.val}
              </span>
            </div>
          ))}
          <div
            style={{
              borderTop: "1px solid #e5e7eb",
              paddingTop: 10,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
            }}
          >
            <span style={{ fontWeight: 600, fontSize: 15 }}>
              Your estimated gap fee
            </span>
            <span
              style={{
                fontWeight: 700,
                fontSize: 24,
                color: result.your_gap === 0 ? T : "#E24B4A",
              }}
            >
              ${result.your_gap.toFixed(2)}
            </span>
          </div>
          {result.is_bulk_billed && (
            <p
              style={{
                fontSize: 12,
                color: TD,
                margin: "8px 0 0",
                background: TL,
                padding: "6px 10px",
                borderRadius: 8,
              }}
            >
              Bulk billing — you pay nothing out of pocket.
            </p>
          )}
          <p
            style={{
              fontSize: 11,
              color: "#9ca3af",
              marginTop: 10,
              lineHeight: 1.6,
            }}
          >
            {result.disclaimer}
          </p>
        </div>
      )}
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("chat");
  const tabs = [
    { id: "chat", label: "AI Chat" },
    { id: "clinics", label: "Clinic Finder" },
    { id: "cost", label: "Cost Calculator" },
  ];

  return (
    <div style={s.app}>
      <div style={s.header}>
        <div style={s.logo}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path
              d="M9 2.5v13M2.5 9h13"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div>
          <p style={{ margin: 0, fontWeight: 600, fontSize: 17 }}>MediBridge</p>
          <p style={{ margin: 0, fontSize: 11, color: "#6b7280" }}>
            AI Healthcare Navigator · International Students · Australia
          </p>
        </div>
      </div>
      <div style={s.tabs}>
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={s.tab(tab === t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "chat" && <ChatTab />}
      {tab === "clinics" && <ClinicsTab />}
      {tab === "cost" && <CostTab />}
    </div>
  );
}
