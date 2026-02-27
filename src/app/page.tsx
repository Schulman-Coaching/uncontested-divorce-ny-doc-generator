"use client";

import { useState, useEffect, useCallback } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface FormSchema {
  form_id: string;
  form_name: string;
  pdf_file: string;
  description: string;
  variables: Variable[];
}

interface Variable {
  name: string;
  type: string;
  required: boolean;
  description: string;
  options?: string[];
}

interface MasterIndex {
  forms: Record<string, {
    form_name: string;
    pdf_file: string;
    description: string;
    required_variables_count: number;
    optional_variables_count: number;
    schema_file: string;
  }>;
}

interface CaseData {
  case_info: {
    county: string;
    index_number: string;
    date_summons_filed: string;
  };
  plaintiff: {
    name: string;
    address: string;
    ssn: string;
    dob: string;
    phone: string;
    email: string;
    employer_name: string;
    employer_address: string;
    annual_income: string;
  };
  defendant: {
    name: string;
    address: string;
    ssn: string;
    dob: string;
    phone: string;
    employer_name: string;
    employer_address: string;
    annual_income: string;
  };
  marriage: {
    date: string;
    city: string;
    county: string;
    state: string;
    performed_by_clergy: boolean;
  };
  residency: {
    basis: string;
    party: string;
  };
  grounds: {
    type: string;
    details: string;
  };
  children: {
    has_children: boolean;
    count: string;
    details: ChildDetail[];
  };
  custody: {
    type: string;
    primary_custodial_parent: string;
    visitation: string;
  };
  child_support: {
    payor: string;
    amount: string;
    period: string;
  };
  maintenance: {
    requested: boolean;
    payor: string;
    amount: string;
    period: string;
    duration: string;
  };
  property: {
    equitable_distribution: string;
  };
  prior_surname: {
    resume: boolean;
    surname: string;
    party: string;
  };
  attorney: {
    represented: boolean;
    name: string;
    firm: string;
    address: string;
    phone: string;
  };
  selected_forms: string[];
  feedback: string;
}

interface ChildDetail {
  name: string;
  dob: string;
  address: string;
}

// ─── Default State ────────────────────────────────────────────────────────────
const defaultCaseData: CaseData = {
  case_info: { county: "", index_number: "", date_summons_filed: "" },
  plaintiff: { name: "", address: "", ssn: "", dob: "", phone: "", email: "", employer_name: "", employer_address: "", annual_income: "" },
  defendant: { name: "", address: "", ssn: "", dob: "", phone: "", employer_name: "", employer_address: "", annual_income: "" },
  marriage: { date: "", city: "", county: "", state: "New York", performed_by_clergy: false },
  residency: { basis: "", party: "plaintiff" },
  grounds: { type: "irretrievable_breakdown_170_7", details: "The relationship between the parties has broken down irretrievably for a period of at least six months." },
  children: { has_children: false, count: "0", details: [] },
  custody: { type: "", primary_custodial_parent: "", visitation: "" },
  child_support: { payor: "", amount: "", period: "month" },
  maintenance: { requested: false, payor: "", amount: "", period: "month", duration: "" },
  property: { equitable_distribution: "" },
  prior_surname: { resume: false, surname: "", party: "plaintiff" },
  attorney: { represented: false, name: "", firm: "", address: "", phone: "" },
  selected_forms: [],
  feedback: "",
};

// ─── Constants ────────────────────────────────────────────────────────────────
const STEPS = [
  { id: 1, title: "Case Info", short: "Case" },
  { id: 2, title: "Parties", short: "Parties" },
  { id: 3, title: "Marriage & Grounds", short: "Marriage" },
  { id: 4, title: "Children & Support", short: "Children" },
  { id: 5, title: "Additional", short: "More" },
  { id: 6, title: "Select Forms", short: "Forms" },
  { id: 7, title: "Review & Generate", short: "Review" },
];

const NY_COUNTIES = [
  "Albany","Allegany","Bronx","Broome","Cattaraugus","Cayuga","Chautauqua","Chemung","Chenango",
  "Clinton","Columbia","Cortland","Delaware","Dutchess","Erie","Essex","Franklin","Fulton",
  "Genesee","Greene","Hamilton","Herkimer","Jefferson","Kings","Lewis","Livingston","Madison",
  "Monroe","Montgomery","Nassau","New York","Niagara","Oneida","Onondaga","Ontario","Orange",
  "Orleans","Oswego","Otsego","Putnam","Queens","Rensselaer","Richmond","Rockland","Saratoga",
  "Schenectady","Schoharie","Schuyler","Seneca","St. Lawrence","Steuben","Suffolk","Sullivan",
  "Tioga","Tompkins","Ulster","Warren","Washington","Wayne","Westchester","Wyoming","Yates"
];

const RESIDENCY_OPTIONS = [
  { value: "A_two_years", label: "A - Either party resided in NY for 2+ continuous years" },
  { value: "B_one_year_married_in_NY", label: "B - 1+ year residency; married in NY" },
  { value: "B_one_year_resided_as_married", label: "B - 1+ year residency; resided as married in NY" },
  { value: "C_cause_in_NY_one_year", label: "C - Cause occurred in NY; 1+ year residency" },
  { value: "D_both_NY_residents_cause_in_NY", label: "D - Both NY residents; cause occurred in NY" },
  { value: "E_cause_in_NY_plaintiff_resident_at_commencement", label: "E - Cause in NY; plaintiff resident at commencement" },
];

const GROUNDS_OPTIONS = [
  { value: "irretrievable_breakdown_170_7", label: "DRL \u00a7170(7) - Irretrievable Breakdown (6+ months)" },
  { value: "cruel_treatment_170_1", label: "DRL \u00a7170(1) - Cruel and Inhuman Treatment" },
  { value: "abandonment_170_2", label: "DRL \u00a7170(2) - Abandonment (1+ year)" },
  { value: "imprisonment_170_3", label: "DRL \u00a7170(3) - Imprisonment (3+ years)" },
  { value: "adultery_170_4", label: "DRL \u00a7170(4) - Adultery" },
  { value: "separation_judgment_170_5", label: "DRL \u00a7170(5) - Separation Judgment (1+ year)" },
  { value: "separation_agreement_170_6", label: "DRL \u00a7170(6) - Separation Agreement (1+ year)" },
];

// ─── Shared label component ──────────────────────────────────────────────────
function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label style={{ display: "block", fontWeight: 500, marginBottom: "0.25rem", fontSize: "0.875rem" }}>
      {children} {required !== undefined && <span className={`badge ${required ? "badge-required" : "badge-optional"}`}>{required ? "Required" : "Optional"}</span>}
    </label>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function Home() {
  const [step, setStep] = useState(1);
  const [caseData, setCaseData] = useState<CaseData>(defaultCaseData);
  const [masterIndex, setMasterIndex] = useState<MasterIndex | null>(null);
  const [schemas, setSchemas] = useState<Record<string, FormSchema>>({});
  const [loading, setLoading] = useState(true);
  const [generated, setGenerated] = useState(false);

  useEffect(() => {
    fetch("/schemas/_master_index.json")
      .then(r => r.json())
      .then((data: MasterIndex) => {
        setMasterIndex(data);
        setLoading(false);
        const commonForms = ["UD-1", "UD-2", "UD-3", "UD-5", "UD-6", "UD-7", "UD-9", "UD-10", "UD-11", "UD-12", "UD-13", "UD-14", "UD-15", "CERT_DISSOLUTION", "UCS-111"];
        setCaseData(prev => ({ ...prev, selected_forms: commonForms.filter(f => f in data.forms) }));
      })
      .catch(console.error);
  }, []);

  const loadSchema = useCallback(async (formId: string) => {
    if (schemas[formId] || !masterIndex) return;
    const info = masterIndex.forms[formId];
    if (!info) return;
    try {
      const r = await fetch(`/schemas/${info.schema_file}`);
      const data = await r.json();
      setSchemas(prev => ({ ...prev, [formId]: data }));
    } catch (e) { console.error(e); }
  }, [schemas, masterIndex]);

  const updateField = (section: keyof CaseData, field: string, value: unknown) => {
    setCaseData(prev => ({
      ...prev,
      [section]: typeof prev[section] === "object" && prev[section] !== null
        ? { ...(prev[section] as Record<string, unknown>), [field]: value }
        : value,
    }));
  };

  const toggleForm = (formId: string) => {
    setCaseData(prev => ({
      ...prev,
      selected_forms: prev.selected_forms.includes(formId)
        ? prev.selected_forms.filter(f => f !== formId)
        : [...prev.selected_forms, formId],
    }));
  };

  const addChild = () => {
    setCaseData(prev => ({
      ...prev,
      children: { ...prev.children, details: [...prev.children.details, { name: "", dob: "", address: "" }] },
    }));
  };

  const updateChild = (idx: number, field: string, value: string) => {
    setCaseData(prev => {
      const details = [...prev.children.details];
      details[idx] = { ...details[idx], [field]: value };
      return { ...prev, children: { ...prev.children, details } };
    });
  };

  const removeChild = (idx: number) => {
    setCaseData(prev => ({
      ...prev,
      children: { ...prev.children, details: prev.children.details.filter((_, i) => i !== idx) },
    }));
  };

  const downloadCaseJSON = () => {
    const blob = new Blob([JSON.stringify(caseData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `case_data_${caseData.plaintiff.name.replace(/\s+/g, "_") || "case"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "1.5rem", fontWeight: 600, color: "var(--primary)" }}>Loading Document Generator...</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--card-bg)" }}>
      <header style={{ background: "var(--primary)", color: "white", padding: "1rem 2rem", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
        <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
          <h1 style={{ fontSize: "1.25rem", fontWeight: 700, margin: 0 }}>NY Uncontested Divorce Document Generator</h1>
          <p style={{ fontSize: "0.8rem", opacity: 0.8, margin: "0.25rem 0 0" }}>Testing Preview &mdash; Provide feedback at the end</p>
        </div>
      </header>

      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "2rem 1rem" }}>
        {/* Step Indicator */}
        <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", maxWidth: "700px", margin: "0 auto 2rem" }}>
          {STEPS.map((s, i) => (
            <div key={s.id} style={{ display: "flex", alignItems: "center" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.25rem" }}>
                <div
                  className={`step-dot ${step === s.id ? "active" : step > s.id ? "completed" : ""}`}
                  onClick={() => setStep(s.id)}
                  style={{ cursor: "pointer" }}
                >
                  {step > s.id ? "\u2713" : s.id}
                </div>
                <span style={{ fontSize: "0.625rem", color: step >= s.id ? "var(--primary)" : "var(--muted)", fontWeight: step === s.id ? 600 : 400 }}>
                  {s.short}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`step-connector ${step > s.id ? "completed" : ""}`} style={{ width: "2.5rem", margin: "0 0.25rem", marginBottom: "1rem" }} />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <div className="card" style={{ maxWidth: "800px", margin: "0 auto" }}>
          {step === 1 && <StepCaseInfo caseData={caseData} updateField={updateField} />}
          {step === 2 && <StepParties caseData={caseData} updateField={updateField} />}
          {step === 3 && <StepMarriage caseData={caseData} updateField={updateField} />}
          {step === 4 && <StepChildren caseData={caseData} updateField={updateField} addChild={addChild} updateChild={updateChild} removeChild={removeChild} />}
          {step === 5 && <StepAdditional caseData={caseData} updateField={updateField} />}
          {step === 6 && masterIndex && <StepForms caseData={caseData} masterIndex={masterIndex} toggleForm={toggleForm} loadSchema={loadSchema} schemas={schemas} />}
          {step === 7 && masterIndex && <StepReview caseData={caseData} masterIndex={masterIndex} generated={generated} onGenerate={() => setGenerated(true)} onDownloadJSON={downloadCaseJSON} updateField={updateField} />}

          {/* Navigation */}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "2rem", paddingTop: "1.5rem", borderTop: "1px solid var(--border)" }}>
            <button className="btn btn-outline" onClick={() => setStep(Math.max(1, step - 1))} disabled={step === 1} style={{ opacity: step === 1 ? 0.5 : 1 }}>
              &larr; Previous
            </button>
            {step < 7 ? (
              <button className="btn btn-primary" onClick={() => setStep(step + 1)}>Next &rarr;</button>
            ) : !generated ? (
              <button className="btn btn-accent" onClick={() => setGenerated(true)}>Generate Documents</button>
            ) : null}
          </div>
        </div>
      </main>

      <footer style={{ textAlign: "center", padding: "2rem", color: "var(--muted)", fontSize: "0.75rem" }}>
        <p>This tool is for testing purposes only. Documents should be reviewed by a licensed attorney before filing.</p>
        <p style={{ marginTop: "0.25rem" }}>Not legal advice. Consult with a qualified attorney for legal matters.</p>
      </footer>
    </div>
  );
}

// ─── Step 1: Case Info ────────────────────────────────────────────────────────
function StepCaseInfo({ caseData, updateField }: { caseData: CaseData; updateField: (s: keyof CaseData, f: string, v: unknown) => void }) {
  return (
    <div>
      <h2 className="card-header">Case Information</h2>
      <div style={{ display: "grid", gap: "1rem" }}>
        <div>
          <FieldLabel required>County</FieldLabel>
          <select value={caseData.case_info.county} onChange={e => updateField("case_info", "county", e.target.value)}>
            <option value="">Select county...</option>
            {NY_COUNTIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel required={false}>Index Number</FieldLabel>
          <input type="text" placeholder="e.g., XXXXX/2026" value={caseData.case_info.index_number} onChange={e => updateField("case_info", "index_number", e.target.value)} />
          <p style={{ fontSize: "0.75rem", color: "var(--muted)", marginTop: "0.25rem" }}>Leave blank if not yet assigned</p>
        </div>
        <div>
          <FieldLabel>Date Summons Filed</FieldLabel>
          <input type="date" value={caseData.case_info.date_summons_filed} onChange={e => updateField("case_info", "date_summons_filed", e.target.value)} />
        </div>
      </div>
    </div>
  );
}

// ─── Step 2: Parties ──────────────────────────────────────────────────────────
function StepParties({ caseData, updateField }: { caseData: CaseData; updateField: (s: keyof CaseData, f: string, v: unknown) => void }) {
  const PersonGrid = ({ prefix, data }: { prefix: "plaintiff" | "defendant"; data: CaseData["plaintiff"] | CaseData["defendant"] }) => (
    <div style={{ display: "grid", gap: "0.75rem", gridTemplateColumns: "1fr 1fr", marginBottom: "1.5rem" }}>
      <div style={{ gridColumn: "span 2" }}>
        <FieldLabel>Full Name</FieldLabel>
        <input type="text" value={data.name} onChange={e => updateField(prefix, "name", e.target.value)} placeholder="First Middle Last" />
      </div>
      <div style={{ gridColumn: "span 2" }}>
        <FieldLabel>Address</FieldLabel>
        <input type="text" value={data.address} onChange={e => updateField(prefix, "address", e.target.value)} placeholder="Full street address, city, state, zip" />
      </div>
      <div>
        <FieldLabel>Date of Birth</FieldLabel>
        <input type="date" value={data.dob} onChange={e => updateField(prefix, "dob", e.target.value)} />
      </div>
      <div>
        <FieldLabel>SSN (last 4)</FieldLabel>
        <input type="text" value={data.ssn} onChange={e => updateField(prefix, "ssn", e.target.value)} placeholder="XXX-XX-1234" />
      </div>
      <div>
        <FieldLabel>Phone</FieldLabel>
        <input type="tel" value={data.phone} onChange={e => updateField(prefix, "phone", e.target.value)} />
      </div>
      {prefix === "plaintiff" && (
        <div>
          <FieldLabel>Email</FieldLabel>
          <input type="email" value={(data as CaseData["plaintiff"]).email} onChange={e => updateField(prefix, "email", e.target.value)} />
        </div>
      )}
      <div>
        <FieldLabel>Employer</FieldLabel>
        <input type="text" value={data.employer_name} onChange={e => updateField(prefix, "employer_name", e.target.value)} />
      </div>
      <div>
        <FieldLabel>Annual Income</FieldLabel>
        <input type="text" value={data.annual_income} onChange={e => updateField(prefix, "annual_income", e.target.value)} placeholder="e.g., 75000" />
      </div>
    </div>
  );

  return (
    <div>
      <h2 className="card-header">Party Information</h2>
      <h3 style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.75rem", color: "var(--primary-light)" }}>Plaintiff</h3>
      <PersonGrid prefix="plaintiff" data={caseData.plaintiff} />
      <h3 style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.75rem", color: "var(--primary-light)" }}>Defendant</h3>
      <PersonGrid prefix="defendant" data={caseData.defendant} />
    </div>
  );
}

// ─── Step 3: Marriage & Grounds ───────────────────────────────────────────────
function StepMarriage({ caseData, updateField }: { caseData: CaseData; updateField: (s: keyof CaseData, f: string, v: unknown) => void }) {
  return (
    <div>
      <h2 className="card-header">Marriage Details &amp; Grounds</h2>
      <h3 style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.75rem", color: "var(--primary-light)" }}>Marriage Information</h3>
      <div style={{ display: "grid", gap: "0.75rem", gridTemplateColumns: "1fr 1fr", marginBottom: "1.5rem" }}>
        <div><FieldLabel>Date of Marriage</FieldLabel><input type="date" value={caseData.marriage.date} onChange={e => updateField("marriage", "date", e.target.value)} /></div>
        <div><FieldLabel>City/Town</FieldLabel><input type="text" value={caseData.marriage.city} onChange={e => updateField("marriage", "city", e.target.value)} /></div>
        <div><FieldLabel>County</FieldLabel><input type="text" value={caseData.marriage.county} onChange={e => updateField("marriage", "county", e.target.value)} /></div>
        <div><FieldLabel>State</FieldLabel><input type="text" value={caseData.marriage.state} onChange={e => updateField("marriage", "state", e.target.value)} /></div>
        <div style={{ gridColumn: "span 2" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
            <input type="checkbox" checked={caseData.marriage.performed_by_clergy} onChange={e => updateField("marriage", "performed_by_clergy", e.target.checked)} style={{ width: "1rem", height: "1rem" }} />
            <span style={{ fontSize: "0.875rem" }}>Marriage was performed by clergy/minister</span>
          </label>
        </div>
      </div>
      <h3 style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.75rem", color: "var(--primary-light)" }}>Residency Basis</h3>
      <div style={{ display: "grid", gap: "0.75rem", marginBottom: "1.5rem" }}>
        <div>
          <FieldLabel>Jurisdictional Basis (DRL &sect;230)</FieldLabel>
          <select value={caseData.residency.basis} onChange={e => updateField("residency", "basis", e.target.value)}>
            <option value="">Select basis...</option>
            {RESIDENCY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel>Which party satisfies residency?</FieldLabel>
          <select value={caseData.residency.party} onChange={e => updateField("residency", "party", e.target.value)}>
            <option value="plaintiff">Plaintiff</option>
            <option value="defendant">Defendant</option>
            <option value="both">Both</option>
          </select>
        </div>
      </div>
      <h3 style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.75rem", color: "var(--primary-light)" }}>Grounds for Divorce</h3>
      <div style={{ display: "grid", gap: "0.75rem" }}>
        <div>
          <FieldLabel>Grounds</FieldLabel>
          <select value={caseData.grounds.type} onChange={e => updateField("grounds", "type", e.target.value)}>
            {GROUNDS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel>Details / Description</FieldLabel>
          <textarea rows={3} value={caseData.grounds.details} onChange={e => updateField("grounds", "details", e.target.value)} style={{ resize: "vertical" }} />
        </div>
      </div>
    </div>
  );
}

// ─── Step 4: Children & Support ───────────────────────────────────────────────
function StepChildren({ caseData, updateField, addChild, updateChild, removeChild }: {
  caseData: CaseData; updateField: (s: keyof CaseData, f: string, v: unknown) => void;
  addChild: () => void; updateChild: (i: number, f: string, v: string) => void; removeChild: (i: number) => void;
}) {
  return (
    <div>
      <h2 className="card-header">Children &amp; Support</h2>
      <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", marginBottom: "0.75rem" }}>
        <input type="checkbox" checked={caseData.children.has_children} onChange={e => updateField("children", "has_children", e.target.checked)} style={{ width: "1rem", height: "1rem" }} />
        <span style={{ fontSize: "0.875rem", fontWeight: 500 }}>There are minor children of the marriage</span>
      </label>
      {caseData.children.has_children && (
        <div style={{ marginLeft: "1.5rem" }}>
          {caseData.children.details.map((child, idx) => (
            <div key={idx} style={{ padding: "1rem", border: "1px solid var(--border)", borderRadius: "0.375rem", marginBottom: "0.75rem", background: "var(--card-bg)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                <strong style={{ fontSize: "0.875rem" }}>Child {idx + 1}</strong>
                <button onClick={() => removeChild(idx)} style={{ color: "var(--accent)", cursor: "pointer", background: "none", border: "none", fontSize: "0.8rem" }}>Remove</button>
              </div>
              <div style={{ display: "grid", gap: "0.5rem", gridTemplateColumns: "1fr 1fr" }}>
                <div><label style={{ fontSize: "0.75rem" }}>Full Name</label><input type="text" value={child.name} onChange={e => updateChild(idx, "name", e.target.value)} /></div>
                <div><label style={{ fontSize: "0.75rem" }}>Date of Birth</label><input type="date" value={child.dob} onChange={e => updateChild(idx, "dob", e.target.value)} /></div>
                <div style={{ gridColumn: "span 2" }}><label style={{ fontSize: "0.75rem" }}>Address</label><input type="text" value={child.address} onChange={e => updateChild(idx, "address", e.target.value)} /></div>
              </div>
            </div>
          ))}
          <button className="btn btn-outline" onClick={addChild} style={{ fontSize: "0.8rem", marginBottom: "1.5rem" }}>+ Add Child</button>

          <h3 style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.75rem", color: "var(--primary-light)" }}>Custody</h3>
          <div style={{ display: "grid", gap: "0.75rem", gridTemplateColumns: "1fr 1fr", marginBottom: "1.5rem" }}>
            <div><FieldLabel>Custody Type</FieldLabel>
              <select value={caseData.custody.type} onChange={e => updateField("custody", "type", e.target.value)}>
                <option value="">Select...</option><option value="sole">Sole</option><option value="joint">Joint</option>
              </select>
            </div>
            <div><FieldLabel>Primary Custodial Parent</FieldLabel>
              <select value={caseData.custody.primary_custodial_parent} onChange={e => updateField("custody", "primary_custodial_parent", e.target.value)}>
                <option value="">Select...</option><option value="plaintiff">Plaintiff</option><option value="defendant">Defendant</option>
              </select>
            </div>
            <div style={{ gridColumn: "span 2" }}><FieldLabel>Visitation Schedule</FieldLabel>
              <textarea rows={2} value={caseData.custody.visitation} onChange={e => updateField("custody", "visitation", e.target.value)} style={{ resize: "vertical" }} />
            </div>
          </div>

          <h3 style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.75rem", color: "var(--primary-light)" }}>Child Support</h3>
          <div style={{ display: "grid", gap: "0.75rem", gridTemplateColumns: "1fr 1fr 1fr" }}>
            <div><FieldLabel>Payor</FieldLabel>
              <select value={caseData.child_support.payor} onChange={e => updateField("child_support", "payor", e.target.value)}>
                <option value="">Select...</option><option value="plaintiff">Plaintiff</option><option value="defendant">Defendant</option>
              </select>
            </div>
            <div><FieldLabel>Amount ($)</FieldLabel><input type="text" value={caseData.child_support.amount} onChange={e => updateField("child_support", "amount", e.target.value)} /></div>
            <div><FieldLabel>Per</FieldLabel>
              <select value={caseData.child_support.period} onChange={e => updateField("child_support", "period", e.target.value)}>
                <option value="month">Month</option><option value="biweekly">Bi-weekly</option><option value="week">Week</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Step 5: Additional Details ───────────────────────────────────────────────
function StepAdditional({ caseData, updateField }: { caseData: CaseData; updateField: (s: keyof CaseData, f: string, v: unknown) => void }) {
  return (
    <div>
      <h2 className="card-header">Additional Details</h2>

      <h3 style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.75rem", color: "var(--primary-light)" }}>Maintenance (Spousal Support)</h3>
      <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", marginBottom: "0.75rem" }}>
        <input type="checkbox" checked={caseData.maintenance.requested} onChange={e => updateField("maintenance", "requested", e.target.checked)} style={{ width: "1rem", height: "1rem" }} />
        <span style={{ fontSize: "0.875rem", fontWeight: 500 }}>Maintenance is requested</span>
      </label>
      {caseData.maintenance.requested && (
        <div style={{ display: "grid", gap: "0.75rem", gridTemplateColumns: "1fr 1fr", marginLeft: "1.5rem", marginBottom: "1.5rem" }}>
          <div><FieldLabel>Payor</FieldLabel>
            <select value={caseData.maintenance.payor} onChange={e => updateField("maintenance", "payor", e.target.value)}>
              <option value="">Select...</option><option value="plaintiff">Plaintiff</option><option value="defendant">Defendant</option>
            </select>
          </div>
          <div><FieldLabel>Amount ($)</FieldLabel><input type="text" value={caseData.maintenance.amount} onChange={e => updateField("maintenance", "amount", e.target.value)} /></div>
          <div><FieldLabel>Per</FieldLabel>
            <select value={caseData.maintenance.period} onChange={e => updateField("maintenance", "period", e.target.value)}>
              <option value="month">Month</option><option value="biweekly">Bi-weekly</option><option value="week">Week</option>
            </select>
          </div>
          <div><FieldLabel>Duration</FieldLabel><input type="text" value={caseData.maintenance.duration} onChange={e => updateField("maintenance", "duration", e.target.value)} placeholder="e.g., 3 years" /></div>
        </div>
      )}

      <h3 style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.75rem", color: "var(--primary-light)" }}>Property</h3>
      <div style={{ marginBottom: "1.5rem" }}>
        <FieldLabel>Equitable Distribution Notes</FieldLabel>
        <textarea rows={3} value={caseData.property.equitable_distribution} onChange={e => updateField("property", "equitable_distribution", e.target.value)} placeholder="e.g., Per settlement agreement dated..." style={{ resize: "vertical" }} />
      </div>

      <h3 style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.75rem", color: "var(--primary-light)" }}>Prior Surname</h3>
      <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", marginBottom: "0.75rem" }}>
        <input type="checkbox" checked={caseData.prior_surname.resume} onChange={e => updateField("prior_surname", "resume", e.target.checked)} style={{ width: "1rem", height: "1rem" }} />
        <span style={{ fontSize: "0.875rem", fontWeight: 500 }}>A party wishes to resume use of a prior surname</span>
      </label>
      {caseData.prior_surname.resume && (
        <div style={{ display: "grid", gap: "0.75rem", gridTemplateColumns: "1fr 1fr", marginLeft: "1.5rem", marginBottom: "1.5rem" }}>
          <div><FieldLabel>Prior Surname</FieldLabel><input type="text" value={caseData.prior_surname.surname} onChange={e => updateField("prior_surname", "surname", e.target.value)} /></div>
          <div><FieldLabel>Which Party</FieldLabel>
            <select value={caseData.prior_surname.party} onChange={e => updateField("prior_surname", "party", e.target.value)}>
              <option value="plaintiff">Plaintiff</option><option value="defendant">Defendant</option>
            </select>
          </div>
        </div>
      )}

      <h3 style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.75rem", color: "var(--primary-light)" }}>Attorney</h3>
      <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", marginBottom: "0.75rem" }}>
        <input type="checkbox" checked={caseData.attorney.represented} onChange={e => updateField("attorney", "represented", e.target.checked)} style={{ width: "1rem", height: "1rem" }} />
        <span style={{ fontSize: "0.875rem", fontWeight: 500 }}>Plaintiff is represented by an attorney</span>
      </label>
      {caseData.attorney.represented && (
        <div style={{ display: "grid", gap: "0.75rem", gridTemplateColumns: "1fr 1fr", marginLeft: "1.5rem" }}>
          <div><FieldLabel>Attorney Name</FieldLabel><input type="text" value={caseData.attorney.name} onChange={e => updateField("attorney", "name", e.target.value)} /></div>
          <div><FieldLabel>Firm Name</FieldLabel><input type="text" value={caseData.attorney.firm} onChange={e => updateField("attorney", "firm", e.target.value)} /></div>
          <div><FieldLabel>Address</FieldLabel><input type="text" value={caseData.attorney.address} onChange={e => updateField("attorney", "address", e.target.value)} /></div>
          <div><FieldLabel>Phone</FieldLabel><input type="tel" value={caseData.attorney.phone} onChange={e => updateField("attorney", "phone", e.target.value)} /></div>
        </div>
      )}
    </div>
  );
}

// ─── Step 6: Form Selection ───────────────────────────────────────────────────
function StepForms({ caseData, masterIndex, toggleForm, loadSchema, schemas }: {
  caseData: CaseData; masterIndex: MasterIndex; toggleForm: (f: string) => void;
  loadSchema: (f: string) => void; schemas: Record<string, FormSchema>;
}) {
  const [expandedForm, setExpandedForm] = useState<string | null>(null);
  const mainForms = Object.entries(masterIndex.forms).filter(([id]) => id.startsWith("UD") || id === "CERT_DISSOLUTION" || id === "UCS-111");
  const suppForms = Object.entries(masterIndex.forms).filter(([id]) => !id.startsWith("UD") && id !== "CERT_DISSOLUTION" && id !== "UCS-111");

  return (
    <div>
      <h2 className="card-header">Select Forms to Generate</h2>
      <p style={{ fontSize: "0.875rem", color: "var(--muted)", marginBottom: "1rem" }}>
        <strong>{caseData.selected_forms.length}</strong> form(s) selected. Click a form to toggle selection, or use the Details button to see variables.
      </p>
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
        <button className="btn btn-outline" style={{ fontSize: "0.75rem" }} onClick={() => {
          Object.keys(masterIndex.forms).forEach(id => { if (!caseData.selected_forms.includes(id)) toggleForm(id); });
        }}>Select All</button>
        <button className="btn btn-outline" style={{ fontSize: "0.75rem" }} onClick={() => {
          [...caseData.selected_forms].forEach(id => toggleForm(id));
        }}>Clear All</button>
      </div>

      <p className="section-title">Main Forms (UD Series)</p>
      <div style={{ display: "grid", gap: "0.5rem", marginBottom: "1.5rem" }}>
        {mainForms.map(([id, info]) => (
          <div key={id}>
            <div className={`form-check ${caseData.selected_forms.includes(id) ? "selected" : ""}`} onClick={() => toggleForm(id)}>
              <input type="checkbox" checked={caseData.selected_forms.includes(id)} onChange={() => {}} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, fontSize: "0.875rem" }}>{id} &mdash; {info.form_name}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>{info.description}</div>
                <div style={{ fontSize: "0.7rem", marginTop: "0.25rem" }}>
                  <span style={{ color: "var(--accent)" }}>{info.required_variables_count} required</span>
                  {info.optional_variables_count > 0 && <span style={{ color: "var(--muted)" }}> &middot; {info.optional_variables_count} optional</span>}
                </div>
              </div>
              <button className="btn btn-outline" style={{ fontSize: "0.7rem", padding: "0.25rem 0.5rem", whiteSpace: "nowrap" }}
                onClick={(e) => { e.stopPropagation(); const next = expandedForm === id ? null : id; setExpandedForm(next); if (next) loadSchema(id); }}>
                {expandedForm === id ? "Hide" : "Details"}
              </button>
            </div>
            {expandedForm === id && schemas[id] && (
              <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderTop: "none", borderRadius: "0 0 0.375rem 0.375rem", padding: "0.75rem 1rem", fontSize: "0.8rem" }}>
                <strong>Variables:</strong>
                <div style={{ display: "grid", gap: "0.25rem", marginTop: "0.5rem" }}>
                  {schemas[id].variables.map(v => (
                    <div key={v.name} style={{ display: "flex", gap: "0.5rem", alignItems: "baseline", flexWrap: "wrap" }}>
                      <code style={{ fontSize: "0.75rem", background: "#e2e8f0", padding: "0.125rem 0.375rem", borderRadius: "0.25rem" }}>{v.name}</code>
                      <span style={{ fontSize: "0.7rem", color: "var(--muted)" }}>({v.type})</span>
                      <span className={`badge ${v.required ? "badge-required" : "badge-optional"}`}>{v.required ? "req" : "opt"}</span>
                      <span style={{ fontSize: "0.75rem" }}>{v.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <p className="section-title">Supplemental Appendix Forms</p>
      <div style={{ display: "grid", gap: "0.5rem" }}>
        {suppForms.map(([id, info]) => (
          <div key={id} className={`form-check ${caseData.selected_forms.includes(id) ? "selected" : ""}`} onClick={() => toggleForm(id)}>
            <input type="checkbox" checked={caseData.selected_forms.includes(id)} onChange={() => {}} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 500, fontSize: "0.875rem" }}>{id} &mdash; {info.form_name}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>{info.description}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Step 7: Review & Generate ────────────────────────────────────────────────
function StepReview({ caseData, masterIndex, generated, onGenerate, onDownloadJSON, updateField }: {
  caseData: CaseData; masterIndex: MasterIndex; generated: boolean;
  onGenerate: () => void; onDownloadJSON: () => void;
  updateField: (s: keyof CaseData, f: string, v: unknown) => void;
}) {
  const Row = ({ label, value }: { label: string; value: string }) => (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "0.375rem 0", borderBottom: "1px solid #f0f0f0", fontSize: "0.875rem" }}>
      <span style={{ color: "var(--muted)", fontWeight: 500 }}>{label}</span>
      <span style={{ textAlign: "right", maxWidth: "60%" }}>{value || "\u2014"}</span>
    </div>
  );

  return (
    <div>
      <h2 className="card-header">Review Case Data</h2>

      <div style={{ marginBottom: "1.5rem" }}>
        <p className="section-title">Case Information</p>
        <Row label="County" value={caseData.case_info.county} />
        <Row label="Index Number" value={caseData.case_info.index_number} />
        <Row label="Date Filed" value={caseData.case_info.date_summons_filed} />
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <p className="section-title">Plaintiff</p>
        <Row label="Name" value={caseData.plaintiff.name} />
        <Row label="Address" value={caseData.plaintiff.address} />
        <Row label="DOB" value={caseData.plaintiff.dob} />
        <Row label="Income" value={caseData.plaintiff.annual_income ? `$${Number(caseData.plaintiff.annual_income).toLocaleString()}` : ""} />
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <p className="section-title">Defendant</p>
        <Row label="Name" value={caseData.defendant.name} />
        <Row label="Address" value={caseData.defendant.address} />
        <Row label="DOB" value={caseData.defendant.dob} />
        <Row label="Income" value={caseData.defendant.annual_income ? `$${Number(caseData.defendant.annual_income).toLocaleString()}` : ""} />
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <p className="section-title">Marriage &amp; Grounds</p>
        <Row label="Marriage Date" value={caseData.marriage.date} />
        <Row label="Location" value={[caseData.marriage.city, caseData.marriage.county, caseData.marriage.state].filter(Boolean).join(", ")} />
        <Row label="Grounds" value={GROUNDS_OPTIONS.find(g => g.value === caseData.grounds.type)?.label || caseData.grounds.type} />
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <p className="section-title">Children &amp; Support</p>
        <Row label="Minor Children" value={caseData.children.has_children ? `Yes (${caseData.children.details.length})` : "No"} />
        {caseData.children.has_children && <>
          <Row label="Custody" value={caseData.custody.type} />
          <Row label="Child Support" value={caseData.child_support.amount ? `$${caseData.child_support.amount}/${caseData.child_support.period}` : ""} />
        </>}
        <Row label="Maintenance" value={caseData.maintenance.requested ? `$${caseData.maintenance.amount}/${caseData.maintenance.period} for ${caseData.maintenance.duration}` : "Not requested"} />
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <p className="section-title">Selected Forms ({caseData.selected_forms.length})</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
          {caseData.selected_forms.map(id => (
            <span key={id} style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: "0.25rem", padding: "0.25rem 0.5rem", fontSize: "0.75rem", fontWeight: 500 }}>{id}</span>
          ))}
        </div>
      </div>

      {!generated ? (
        <div style={{ textAlign: "center", padding: "1.5rem", background: "var(--card-bg)", borderRadius: "0.5rem", border: "1px solid var(--border)" }}>
          <p style={{ fontSize: "0.875rem", color: "var(--muted)", marginBottom: "1rem" }}>Review the information above, then click Generate.</p>
          <button className="btn btn-accent" style={{ fontSize: "1rem", padding: "0.75rem 2rem" }} onClick={onGenerate}>Generate Documents</button>
        </div>
      ) : (
        <div>
          <div style={{ padding: "1.5rem", background: "#d4edda", borderRadius: "0.5rem", border: "1px solid #c3e6cb", marginBottom: "1.5rem", textAlign: "center" }}>
            <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>{"\u2713"}</div>
            <h3 style={{ color: "#155724", fontWeight: 600, marginBottom: "0.5rem" }}>Documents Ready</h3>
            <p style={{ color: "#155724", fontSize: "0.875rem", marginBottom: "1rem" }}>
              {caseData.selected_forms.length} form(s) ready. Download case data JSON and individual form PDFs below.
            </p>
            <button className="btn btn-success" onClick={onDownloadJSON}>Download Case Data (JSON)</button>
          </div>

          <p className="section-title">Download Individual Form Templates</p>
          <div style={{ display: "grid", gap: "0.5rem", marginBottom: "1.5rem" }}>
            {caseData.selected_forms.map(id => {
              const info = masterIndex.forms[id];
              if (!info) return null;
              return (
                <a key={id} href={`/forms/${info.pdf_file}`} download
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.625rem 0.75rem", border: "1px solid var(--border)", borderRadius: "0.375rem", textDecoration: "none", color: "inherit", fontSize: "0.875rem", background: "white" }}>
                  <span><strong>{id}</strong> &mdash; {info.form_name}</span>
                  <span style={{ color: "var(--primary)", fontWeight: 500, fontSize: "0.8rem" }}>Download PDF &darr;</span>
                </a>
              );
            })}
          </div>

          <div className="feedback-area">
            <h3 style={{ fontWeight: 600, marginBottom: "0.5rem", color: "#92400e" }}>Attorney Feedback</h3>
            <p style={{ fontSize: "0.8rem", color: "#92400e", marginBottom: "0.75rem" }}>
              Please share any observations about accuracy, usability, missing features, or suggested improvements.
            </p>
            <textarea rows={5} placeholder="Enter your feedback here..." value={caseData.feedback}
              onChange={e => updateField("feedback" as keyof CaseData, "feedback", e.target.value)}
              style={{ resize: "vertical", border: "1px solid #fcd34d" }} />
            <button className="btn btn-primary" style={{ marginTop: "0.75rem" }} onClick={() => {
              const blob = new Blob([JSON.stringify({ feedback: caseData.feedback, timestamp: new Date().toISOString(), forms_selected: caseData.selected_forms }, null, 2)], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a"); a.href = url; a.download = `feedback_${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(url);
              alert("Thank you for your feedback!");
            }}>Submit Feedback</button>
          </div>
        </div>
      )}
    </div>
  );
}
