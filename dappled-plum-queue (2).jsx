import { useState, useEffect } from "react";

const ADMIN_PIN = "1234"; // Change this to your own PIN

const STORAGE_KEY = "dappledplum-queue";

/* ── Tiny helpers ── */
const loadQueue = async () => {
  try {
    const res = await window.storage.get(STORAGE_KEY, true);
    return res ? JSON.parse(res.value) : [];
  } catch { return []; }
};

const saveQueue = async (queue) => {
  try {
    await window.storage.set(STORAGE_KEY, JSON.stringify(queue), true);
  } catch (e) { console.error(e); }
};

/* ══════════════════════════════════════════
   CLIENT VIEW — sign-up form
══════════════════════════════════════════ */
function ClientView() {
  const [step, setStep] = useState("form"); // form | success
  const [myNumber, setMyNumber] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", phone: "",
    petName: "", petType: "",
  });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) e.email = "Valid email required";
    if (!form.phone.trim()) e.phone = "Phone is required";
    return e;
  };

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    const queue = await loadQueue();
    const num = queue.length + 1;
    const entry = {
      id: Date.now(),
      number: num,
      submittedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      ...form,
    };
    await saveQueue([...queue, entry]);
    setMyNumber(num);
    setStep("success");
    setLoading(false);
  };

  const set = (field) => (e) => {
    setForm(f => ({ ...f, [field]: e.target.value }));
    setErrors(er => ({ ...er, [field]: undefined }));
  };

  if (step === "success") return (
    <div style={styles.successWrap}>
      <div style={styles.successCard}>
        <div style={styles.plumCircle}>🌿</div>
        <p style={styles.successLabel}>YOUR NUMBER</p>
        <div style={styles.bigNumber}>#{myNumber}</div>
        <p style={styles.successMsg}>
          You're all set! Angelina will call your name when it's your turn.
          Keep this screen handy — or just remember your number!
        </p>
        <div style={styles.successDetail}>
          {form.petName && <span style={styles.detailPill}>🐾 {form.petName}</span>}
        </div>
        <p style={styles.thankYou}>Thanks for your interest in Dappled Plum Photography!</p>
      </div>
    </div>
  );

  return (
    <div style={styles.clientWrap}>
      {/* Header */}
      <div style={styles.clientHeader}>
        <div style={styles.logoMark}>🌿</div>
        <h1 style={styles.brandName}>Dappled Plum</h1>
        <p style={styles.brandSub}>Photography · Event Sign-Up</p>
      </div>

      <div style={styles.formCard}>
        <h2 style={styles.formTitle}>Save your spot!</h2>
        <p style={styles.formSub}>Fill in your info and we'll get you a number for today's session.</p>

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Your Name *</label>
          <input
            style={{ ...styles.input, ...(errors.name ? styles.inputError : {}) }}
            placeholder="Jane Smith"
            value={form.name}
            onChange={set("name")}
          />
          {errors.name && <span style={styles.errorMsg}>{errors.name}</span>}
        </div>

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Email *</label>
          <input
            style={{ ...styles.input, ...(errors.email ? styles.inputError : {}) }}
            placeholder="jane@email.com"
            type="email"
            value={form.email}
            onChange={set("email")}
          />
          {errors.email && <span style={styles.errorMsg}>{errors.email}</span>}
        </div>

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Phone *</label>
          <input
            style={{ ...styles.input, ...(errors.phone ? styles.inputError : {}) }}
            placeholder="(555) 000-0000"
            type="tel"
            value={form.phone}
            onChange={set("phone")}
          />
          {errors.phone && <span style={styles.errorMsg}>{errors.phone}</span>}
        </div>

        <div style={styles.row}>
          <div style={{ ...styles.fieldGroup, flex: 1 }}>
            <label style={styles.label}>Pet's Name</label>
            <input style={styles.input} placeholder="Biscuit" value={form.petName} onChange={set("petName")} />
          </div>
          <div style={{ ...styles.fieldGroup, flex: 1 }}>
            <label style={styles.label}>Pet Type</label>
            <input style={styles.input} placeholder="Golden Retriever" value={form.petType} onChange={set("petType")} />
          </div>
        </div>

        <button
          style={{ ...styles.submitBtn, opacity: loading ? 0.7 : 1 }}
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? "Saving..." : "Get My Number ✦"}
        </button>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   ADMIN VIEW — queue list
══════════════════════════════════════════ */
function AdminView({ onLock }) {
  const [queue, setQueue] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [clearing, setClearing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    const q = await loadQueue();
    setQueue(q);
    setRefreshing(false);
  };

  useEffect(() => { refresh(); const t = setInterval(refresh, 5000); return () => clearInterval(t); }, []);

  const clearAll = async () => {
    if (!window.confirm("Clear the entire queue? This can't be undone.")) return;
    setClearing(true);
    await saveQueue([]);
    setQueue([]);
    setClearing(false);
  };

  const removeEntry = async (id) => {
    const updated = queue.filter(e => e.id !== id);
    await saveQueue(updated);
    setQueue(updated);
  };

  return (
    <div style={styles.adminWrap}>
      <div style={styles.adminHeader}>
        <div>
          <div style={styles.adminLogo}>🌿 Dappled Plum</div>
          <p style={styles.adminSub}>Event Queue · Admin View</p>
        </div>
        <div style={styles.adminActions}>
          <button style={styles.refreshBtn} onClick={refresh}>{refreshing ? "↻" : "↻ Refresh"}</button>
          <button style={styles.clearBtn} onClick={clearAll} disabled={clearing}>
            {clearing ? "Clearing..." : "Clear Queue"}
          </button>
          <button style={styles.lockBtn} onClick={onLock}>🔒 Lock</button>
        </div>
      </div>

      <div style={styles.statBar}>
        <div style={styles.stat}>
          <span style={styles.statNum}>{queue.length}</span>
          <span style={styles.statLabel}>In Queue</span>
        </div>
        <div style={styles.stat}>
          <span style={styles.statNum}>{queue.filter(e => e.petName).length}</span>
          <span style={styles.statLabel}>With Pets</span>
        </div>
      </div>

      {queue.length === 0 ? (
        <div style={styles.emptyState}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🌿</div>
          <p style={{ color: "#9a8a7a", fontFamily: "Georgia, serif", fontStyle: "italic" }}>
            No sign-ups yet — share that QR code!
          </p>
        </div>
      ) : (
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                {["#", "Name", "Email", "Phone", "Pet", "Time", ""].map(h => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {queue.map((e, i) => (
                <tr key={e.id} style={{ background: i % 2 === 0 ? "#faf7f2" : "#fff" }}>
                  <td style={{ ...styles.td, fontWeight: 700, color: "#c07d5e", width: 40 }}>#{e.number}</td>
                  <td style={{ ...styles.td, fontWeight: 500 }}>{e.name}</td>
                  <td style={styles.td}>{e.email}</td>
                  <td style={styles.td}>{e.phone}</td>
                  <td style={styles.td}>{e.petName ? `${e.petName}${e.petType ? ` (${e.petType})` : ""}` : "—"}</td>
                  <td style={{ ...styles.td, color: "#9a8a7a", fontSize: 12 }}>{e.submittedAt}</td>
                  <td style={styles.td}>
                    <button style={styles.removeBtn} onClick={() => removeEntry(e.id)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p style={styles.autoRefresh}>Auto-refreshes every 5 seconds</p>
    </div>
  );
}

/* ══════════════════════════════════════════
   PIN GATE
══════════════════════════════════════════ */
function PinGate({ onUnlock }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState(false);

  const check = () => {
    if (pin === ADMIN_PIN) { onUnlock(); }
    else { setErr(true); setPin(""); setTimeout(() => setErr(false), 1500); }
  };

  return (
    <div style={styles.pinWrap}>
      <div style={styles.pinCard}>
        <div style={styles.logoMark}>🌿</div>
        <h2 style={styles.pinTitle}>Admin Access</h2>
        <p style={styles.pinSub}>Enter your PIN to view the queue</p>
        <input
          style={{ ...styles.input, textAlign: "center", letterSpacing: "0.4em", fontSize: 22,
            borderColor: err ? "#e07070" : undefined, width: "100%", maxWidth: 200 }}
          type="password"
          maxLength={6}
          placeholder="••••"
          value={pin}
          onChange={e => setPin(e.target.value)}
          onKeyDown={e => e.key === "Enter" && check()}
          autoFocus
        />
        {err && <p style={{ color: "#e07070", fontSize: 13, marginTop: 6 }}>Incorrect PIN</p>}
        <button style={{ ...styles.submitBtn, marginTop: 16, width: "100%", maxWidth: 200 }} onClick={check}>
          Enter
        </button>
        <button
          style={{ marginTop: 12, background: "none", border: "none", color: "#9a8a7a",
            fontSize: 13, cursor: "pointer", textDecoration: "underline" }}
          onClick={() => window.history.back()}
        >
          ← Back to sign-up
        </button>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   ROOT
══════════════════════════════════════════ */
export default function App() {
  const [view, setView] = useState("client"); // client | pin | admin
  const [tapCount, setTapCount] = useState(0);

  // Secret tap on logo 5x to open admin
  const handleLogoTap = () => {
    const next = tapCount + 1;
    setTapCount(next);
    if (next >= 5) { setView("pin"); setTapCount(0); }
    setTimeout(() => setTapCount(0), 3000);
  };

  if (view === "pin") return <PinGate onUnlock={() => setView("admin")} />;
  if (view === "admin") return <AdminView onLock={() => setView("client")} />;

  return (
    <div onClick={() => {}} style={{ minHeight: "100vh" }}>
      <ClientView />
      {/* Hidden admin trigger — tap brand name 5x */}
      <div
        style={{ position: "fixed", bottom: 16, right: 16, width: 40, height: 40,
          borderRadius: "50%", background: "rgba(192,125,94,0.15)",
          display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer", fontSize: 18 }}
        onClick={handleLogoTap}
        title="Admin (tap 5x)"
      >
        🔑
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   STYLES
══════════════════════════════════════════ */
const styles = {
  /* Client */
  clientWrap: {
    minHeight: "100vh",
    background: "linear-gradient(160deg, #faf7f2 0%, #f2e8e0 100%)",
    display: "flex", flexDirection: "column", alignItems: "center",
    padding: "2rem 1rem 4rem",
    fontFamily: "'Georgia', serif",
  },
  clientHeader: {
    textAlign: "center", marginBottom: "2rem",
  },
  logoMark: { fontSize: 36, marginBottom: 8 },
  brandName: {
    fontFamily: "Georgia, serif", fontSize: "2rem", fontWeight: 400,
    color: "#3a3530", letterSpacing: "0.04em", margin: 0,
  },
  brandSub: {
    fontSize: "0.75rem", letterSpacing: "0.2em", textTransform: "uppercase",
    color: "#c07d5e", marginTop: 4,
  },
  formCard: {
    background: "#fff", borderRadius: 24, padding: "2rem",
    maxWidth: 480, width: "100%",
    boxShadow: "0 20px 60px rgba(100,70,50,0.12)",
  },
  formTitle: {
    fontFamily: "Georgia, serif", fontSize: "1.6rem", fontWeight: 400,
    color: "#3a3530", margin: "0 0 4px",
  },
  formSub: { fontSize: "0.88rem", color: "#9a8a7a", marginBottom: "1.5rem", lineHeight: 1.6 },
  fieldGroup: { display: "flex", flexDirection: "column", gap: 4, marginBottom: "1rem" },
  label: { fontSize: "0.7rem", letterSpacing: "0.16em", textTransform: "uppercase", color: "#7a7068" },
  input: {
    padding: "0.75rem 1rem", border: "1.5px solid #e8d8cc", borderRadius: 12,
    fontFamily: "Georgia, serif", fontSize: "0.95rem", color: "#3a3530",
    background: "#faf7f2", outline: "none", transition: "border-color 0.2s",
  },
  inputError: { borderColor: "#e07070" },
  errorMsg: { fontSize: 12, color: "#e07070" },
  row: { display: "flex", gap: "1rem" },

  submitBtn: {
    width: "100%", padding: "0.9rem", marginTop: "0.5rem",
    background: "#c07d5e", border: "none", borderRadius: 50,
    color: "#fff", fontSize: "0.85rem", letterSpacing: "0.1em",
    textTransform: "uppercase", cursor: "pointer", fontFamily: "Georgia, serif",
    transition: "background 0.2s",
  },

  /* Success */
  successWrap: {
    minHeight: "100vh", background: "linear-gradient(160deg, #faf7f2 0%, #f2e8e0 100%)",
    display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem",
  },
  successCard: {
    background: "#fff", borderRadius: 28, padding: "3rem 2.5rem",
    maxWidth: 400, width: "100%", textAlign: "center",
    boxShadow: "0 30px 80px rgba(100,70,50,0.15)",
  },
  plumCircle: { fontSize: 48, marginBottom: 12 },
  successLabel: {
    fontSize: "0.7rem", letterSpacing: "0.22em", textTransform: "uppercase",
    color: "#c49a84", margin: "0 0 8px",
  },
  bigNumber: {
    fontFamily: "Georgia, serif", fontSize: "5rem", fontWeight: 400,
    color: "#c07d5e", lineHeight: 1, marginBottom: "1.2rem",
  },
  successMsg: { fontSize: "0.95rem", color: "#7a7068", lineHeight: 1.7, marginBottom: "1.5rem" },
  successDetail: { display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginBottom: "1.5rem" },
  detailPill: {
    background: "#faf7f2", border: "1px solid #e8d8cc", borderRadius: 50,
    padding: "0.3rem 0.9rem", fontSize: "0.8rem", color: "#7a7068",
  },
  thankYou: { fontSize: "0.8rem", color: "#c49a84", fontStyle: "italic" },

  /* Pin */
  pinWrap: {
    minHeight: "100vh", background: "linear-gradient(160deg, #faf7f2 0%, #f2e8e0 100%)",
    display: "flex", alignItems: "center", justifyContent: "center",
  },
  pinCard: {
    background: "#fff", borderRadius: 24, padding: "2.5rem 2rem",
    maxWidth: 340, width: "100%", textAlign: "center",
    boxShadow: "0 20px 60px rgba(100,70,50,0.12)",
    display: "flex", flexDirection: "column", alignItems: "center",
  },
  pinTitle: { fontFamily: "Georgia, serif", fontSize: "1.5rem", fontWeight: 400, color: "#3a3530", margin: "8px 0 4px" },
  pinSub: { fontSize: "0.85rem", color: "#9a8a7a", marginBottom: "1.5rem" },

  /* Admin */
  adminWrap: {
    minHeight: "100vh", background: "#faf7f2",
    fontFamily: "'Georgia', serif", padding: "2rem",
  },
  adminHeader: {
    display: "flex", justifyContent: "space-between", alignItems: "flex-start",
    marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem",
  },
  adminLogo: { fontFamily: "Georgia, serif", fontSize: "1.4rem", color: "#3a3530" },
  adminSub: { fontSize: "0.72rem", letterSpacing: "0.18em", textTransform: "uppercase", color: "#c07d5e", margin: "4px 0 0" },
  adminActions: { display: "flex", gap: 8, flexWrap: "wrap" },
  refreshBtn: {
    padding: "0.5rem 1rem", borderRadius: 50, border: "1.5px solid #e8d8cc",
    background: "#fff", color: "#7a7068", cursor: "pointer", fontSize: "0.8rem",
  },
  clearBtn: {
    padding: "0.5rem 1rem", borderRadius: 50, border: "1.5px solid #f0c0c0",
    background: "#fff5f5", color: "#c07070", cursor: "pointer", fontSize: "0.8rem",
  },
  lockBtn: {
    padding: "0.5rem 1rem", borderRadius: 50, border: "1.5px solid #e8d8cc",
    background: "#3a3530", color: "#faf7f2", cursor: "pointer", fontSize: "0.8rem",
  },
  statBar: {
    display: "flex", gap: "1rem", marginBottom: "1.5rem", flexWrap: "wrap",
  },
  stat: {
    background: "#fff", borderRadius: 16, padding: "1rem 1.5rem",
    display: "flex", flexDirection: "column", alignItems: "center",
    boxShadow: "0 4px 16px rgba(100,70,50,0.08)", minWidth: 100,
  },
  statNum: { fontFamily: "Georgia, serif", fontSize: "2rem", color: "#c07d5e", lineHeight: 1 },
  statLabel: { fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "#9a8a7a", marginTop: 4 },
  tableWrap: {
    background: "#fff", borderRadius: 20, overflow: "auto",
    boxShadow: "0 8px 30px rgba(100,70,50,0.09)",
  },
  table: { width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" },
  th: {
    padding: "0.9rem 1rem", textAlign: "left", background: "#3a3530", color: "#faf7f2",
    fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 400,
    fontFamily: "Georgia, serif",
  },
  td: { padding: "0.85rem 1rem", color: "#3a3530", borderBottom: "1px solid #f0e8e0" },

  removeBtn: {
    background: "none", border: "none", color: "#c49a84", cursor: "pointer",
    fontSize: 16, padding: "0 4px",
  },
  emptyState: {
    background: "#fff", borderRadius: 20, padding: "4rem",
    textAlign: "center", boxShadow: "0 8px 30px rgba(100,70,50,0.09)",
  },
  autoRefresh: { textAlign: "center", fontSize: "0.72rem", color: "#b0a090", marginTop: "1rem" },
};
