import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AiThinking, AiWaves, Autocomplete, Avatar, Button, Card, Checkbox, Dialog, EmptyState, Icon, IconButton, Input, Notice, PageHeader, RadioGroup, Select, SideSheet, StandardPage, StickyBar, Textarea, highlight, useSheetRoom, useSimulatedAnswer, useToast, wordReveal,
} from "../../components/ds";
import { CANDIDATES, REQUISITIONS, type Requisition } from "../../data/sample";
import { BranchSwitch } from "../../branching/BranchContext";

const COUNTRIES = ["Canada", "India", "Mexico", "United Kingdom", "United States"];
const MAX_CITIES = 3;
const MAX_JOBS = 5;
const YES_NO = [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }];
const JOB_TYPES = [{ value: "perm", label: "Perm" }, { value: "contract", label: "Contract" }];
const NOTICE_OPTIONS = [
  { value: "none", label: "No notice period" },
  { value: "serving", label: "Currently service notice period" },
  { value: "required", label: "Required to serve notice period" },
];
const WORKPLACES = ["Onsite", "Remote", "Hybrid"];
const LENGTH_UNITS = ["years", "months"];
const RELOCATE_OPTIONS = [{ value: "anywhere", label: "Yes, anywhere" }, { value: "cities", label: "Yes, to specific cities" }, { value: "no", label: "No" }];

/** Made-up currencies. `perUsd` is how many of the currency one US dollar buys; `yearly` is the label for an annual rate. */
const CURRENCIES: Record<string, { label: string; symbol: string; perUsd: number; yearly: string; scale: number }> = {
  USD: { label: "USD – US Dollar ($)", symbol: "$", perUsd: 1, yearly: "K/yr", scale: 1000 },
  INR: { label: "INR – Indian Rupee (₹)", symbol: "₹", perUsd: 89.7, yearly: "LPA/yr", scale: 100000 },
  CAD: { label: "CAD – Canadian Dollar ($)", symbol: "$", perUsd: 1.38, yearly: "K/yr", scale: 1000 },
  GBP: { label: "GBP – British Pound (£)", symbol: "£", perUsd: 0.79, yearly: "K/yr", scale: 1000 },
  MXN: { label: "MXN – Mexican Peso ($)", symbol: "$", perUsd: 18.2, yearly: "K/yr", scale: 1000 },
};
const HOURS_PER_YEAR = 2200;

/** Yearly and hourly US dollar figures for a rate typed in the chosen currency and unit. */
function toUsd(rate: string, currency: string, unit: "yearly" | "hourly") {
  const n = parseFloat(rate);
  const c = CURRENCIES[currency]!;
  if (!rate.trim() || Number.isNaN(n)) return null;
  const yearlyLocal = unit === "yearly" ? n * c.scale : n * HOURS_PER_YEAR;
  const yearly = yearlyLocal / c.perUsd;
  return { yearly: Math.round(yearly / 100) * 100, hourly: yearly / HOURS_PER_YEAR };
}
const usd = (n: number, digits = 0) => `$${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

interface Job {
  title: string; company: string; current: boolean;
  currency: string; rate: string; unit: "yearly" | "hourly"; notProvided: boolean;
  length: string; lengthUnit: string; type: string; duties: string;
}
const emptyJob = (): Job => ({ title: "", company: "", current: false, currency: "USD", rate: "", unit: "yearly", notProvided: false, length: "", lengthUnit: "years", type: "", duties: "" });
type Errors = Record<string, string>;

/** Currency, rate and unit, with the converted US dollar figures beside them. */
function RateFields({ idPrefix, currency, rate, unit, notProvided, error, onChange }: {
  idPrefix: string; currency: string; rate: string; unit: "yearly" | "hourly"; notProvided: boolean; error?: string;
  onChange: (patch: { currency?: string; rate?: string; unit?: "yearly" | "hourly"; notProvided?: boolean }) => void;
}) {
  const c = CURRENCIES[currency]!;
  const converted = notProvided ? null : toUsd(rate, currency, unit);
  const figure = (label: string, value: string) => (
    <div className="otto-field" aria-live="polite"><span className="otto-label">{label}</span><span className="otto-rate__value">{value}</span></div>
  );
  return (
    <div className="otto-rate">
      <div className="otto-rate__currency">
        <Select id={`${idPrefix}-currency`} label="Currency" required options={Object.entries(CURRENCIES).map(([value, v]) => ({ value, label: v.label }))} value={currency} onChange={(e) => onChange({ currency: e.target.value })} />
      </div>
      <Input id={`${idPrefix}-rate`} label={`Rate (${c.symbol})`} required={!notProvided} type="number" min={0} step="any" inputMode="decimal" disabled={notProvided} value={notProvided ? "" : rate} error={error} onChange={(e) => onChange({ rate: e.target.value })} />
      <Select id={`${idPrefix}-unit`} label="Per" disabled={notProvided} options={[{ value: "yearly", label: "Year" }, { value: "hourly", label: "Hour" }]} value={unit} onChange={(e) => onChange({ unit: e.target.value as "yearly" | "hourly" })} />
      <div className="otto-rate__to">
        <Icon name="arrowForward" size={20} />
        {figure("Yearly USD", converted ? usd(converted.yearly) : "–")}
      </div>
      {figure("Hourly USD", converted ? usd(converted.hourly, 2) : "–")}
      <div className="otto-rate__none"><Checkbox label="Not provided" checked={notProvided} onChange={(e) => onChange({ notProvided: e.target.checked })} /></div>
    </div>
  );
}

/* ---------- Right-hand panel variants (see branching/branches.ts) ---------- */

function ReqHeader({ req }: { req: Requisition }) {
  return (
    <div className="otto-section">
      <span className="otto-chip otto-chip--lg" style={{ alignSelf: "flex-start" }}>{req.title}</span>
      <span className="otto-body-lg">{req.client}</span>
      <span className="otto-meta"><span>AM: {req.am}</span><span>HM: {req.hm}</span></span>
    </div>
  );
}

function PanelSummary({ req, reveal }: { req: Requisition; reveal: boolean }) {
  // Every generated string in reading order, so the answer can arrive word by word.
  const t = wordReveal([req.summary, ...req.questions.flatMap((q) => [`${q.topic}:`, `“${q.question}”`, `Listen for: ${q.listenFor}`])], reveal);
  return (
    <div className="otto-section">
      <h3 {...t.delay(0)}>What's this job really about?</h3>
      <p>{t.words(0)}</p>
      <h3 {...t.delay(1)}>Screening questions</h3>
      <ol className="otto-qlist">
        {req.questions.map((q, n) => (
          <li key={q.topic} {...t.delay(1 + n * 3)}><b>{t.words(1 + n * 3)}</b> {t.words(2 + n * 3)} <i>{t.words(3 + n * 3)}</i></li>
        ))}
      </ol>
    </div>
  );
}

function PanelChecklist({ req, onAddToNotes }: { req: Requisition; onAddToNotes: (text: string) => void }) {
  const [asked, setAsked] = useState<string[]>([]);
  const toggle = (t: string) => setAsked((a) => (a.includes(t) ? a.filter((x) => x !== t) : [...a, t]));
  return (
    <div>
      <div className="otto-section">
        <h3>In one sentence</h3>
        <p>{req.summary.split(". ")[0]}.</p>
        <div className="flex items-center gap-2" style={{ marginTop: 12 }}>
          <h3 style={{ marginTop: 0, marginRight: "auto" }}>Call checklist</h3>
          <span className="otto-caption otto-muted" aria-live="polite">{asked.length} of {req.questions.length} asked</span>
        </div>
        <div className="flex flex-col gap-3">
          {req.questions.map((q) => (
            <Checkbox
              key={q.topic}
              checked={asked.includes(q.topic)}
              onChange={() => toggle(q.topic)}
              label={<span><b style={{ fontWeight: 600 }}>{q.topic}.</b> {q.question}<span className="otto-caption otto-muted" style={{ display: "block", marginTop: 4 }}>Listen for: {q.listenFor}</span></span>}
            />
          ))}
        </div>
        <Button size="sm" variant="secondary" icon="add" disabled={!asked.length} onClick={() => onAddToNotes(asked.map((t) => `asked re ${t.toLowerCase()}: `).join("\n"))} style={{ alignSelf: "flex-start", marginTop: 8 }}>
          Insert into notes
        </Button>
      </div>
    </div>
  );
}

/* ---------- Page ---------- */

export function NewActivityPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const c = CANDIDATES.find((x) => x.id === id) ?? CANDIDATES[0]!;

  const [req, setReq] = useState<Requisition | null>(null);
  // Nothing to show until a requisition is attached. Attaching one opens the sheet.
  const room = useSheetRoom("regular");
  const [panelChoice, setPanelChoice] = useState<boolean | null>(null);
  const panelOpen = !!req && (panelChoice ?? room);
  const setPanelOpen = (v: boolean) => setPanelChoice(v);
  const ai = useSimulatedAnswer();
  const generating = ai.phase === "thinking" || ai.phase === "leaving";

  // Candidate details. Country and city are pre-filled from the candidate's location.
  const [inMarket, setInMarket] = useState("");
  const [country, setCountry] = useState(/, [A-Z]{2}$/.test(c.location) ? "United States" : "");
  const [city, setCity] = useState(c.location.split(",")[0]!.trim());
  const [relocate, setRelocate] = useState("");
  const [cities, setCities] = useState<string[]>([""]);

  // Job details. The first job is pre-filled by splitting the candidate's current role.
  const [jobs, setJobs] = useState<Job[]>([{ ...emptyJob(), title: c.currentRole.split(",")[0]!.trim(), company: c.currentRole.split(",").slice(1).join(",").trim(), current: true }]);
  const setJob = (i: number, patch: Partial<Job>) => setJobs((js) => js.map((j, k) => (k === i ? { ...j, ...patch } : j)));

  // Next opportunity
  const [notice, setNotice] = useState("none");
  const [availability, setAvailability] = useState("2026-12-01");
  const [workplace, setWorkplace] = useState<string[]>([]);
  const [next, setNext] = useState({ currency: "USD", rate: "", unit: "yearly" as "yearly" | "hourly", notProvided: false });
  const [recruiterNotes, setRecruiterNotes] = useState("");

  // A gentle shake draws the eye to the requisition card until the viewer interacts with it.
  const [nudge, setNudge] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [confirmCancel, setConfirmCancel] = useState(false);
  const clear = (k: string) => setErrors((e) => (e[k] ? { ...e, [k]: "" } : e));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    // [field key, element id to focus, message], in page order so focus goes to the first problem.
    const found: Array<[string, string, string]> = [];
    if (!req) found.push(["req", "requisition", "Attach the requisition this activity is for."]);
    if (!inMarket) found.push(["inMarket", "in-market-yes", "Say whether the candidate is in the job market."]);
    if (!country) found.push(["country", "country", "Choose the country the candidate is in."]);
    if (!city.trim()) found.push(["city", "city", "Enter the city or region the candidate is in."]);
    if (relocate === "cities" && !cities.some((x) => x.trim())) found.push(["cities", "reloc-city-0", "Enter at least one city, or choose anywhere."]);
    jobs.forEach((j, i) => { if (!j.notProvided && !j.rate.trim()) found.push([`job-${i}-rate`, `job-${i}-rate`, "Enter the rate for this job, or check Not provided."]); });
    if (!availability) found.push(["availability", "availability", "Enter when the candidate can start."]);
    if (!next.notProvided && !next.rate.trim()) found.push(["next-rate", "next-rate", "Enter the rate the candidate wants, or check Not provided."]);
    setErrors(Object.fromEntries(found.map(([k, , m]) => [k, m])));
    if (found.length) {
      document.getElementById(found[0]![1])?.focus();
      return;
    }
    toast.success(`Activity logged and attached to ${req!.title}`);
    navigate("/candidates");
  };

  const answer = req && (generating ? (
    <AiThinking leaving={ai.phase === "leaving"} />
  ) : (
    <div className="otto-ai-answer">
      <BranchSwitch
        feature="req-panel"
        variants={{
          "req-panel-summary": <PanelSummary req={req} reveal={ai.phase === "answer"} />,
          "req-panel-checklist": <div {...(ai.phase === "answer" ? { className: "otto-ai-word" } : {})}><PanelChecklist req={req} onAddToNotes={(t) => setRecruiterNotes((n) => (n ? `${n}\n${t}` : t))} /></div>,
        }}
      />
      <div style={{ padding: "0 8px 24px" }}><Notice>Summary and screening questions use AI. Check for accuracy.</Notice></div>
    </div>
  ));
  const panel = req ? (
    <div>
      <ReqHeader req={req} />
      {req.questions.length ? answer : <div className="otto-section"><p className="otto-muted">A summary and screening questions haven't been written for this requisition yet.</p></div>}
    </div>
  ) : (
    <EmptyState icon="badge" title="No requisition attached" text="Attach one to see a plain-language summary of the job and screening questions for this call." />
  );

  return (
    <>
      <StickyBar width="form"
        title={c.name}
        watchId="new-activity-title"
        meta={
          <>
            <a href={`mailto:${c.email}`}><Icon name="mail" size={18} />{c.email}</a>
            <a href={`tel:${c.phone.replace(/\D/g, "")}`}><Icon name="phone" size={18} />{c.phone}</a>
          </>
        }
      >
        <Button variant="secondary" onClick={() => setConfirmCancel(true)}>Cancel</Button>
        <Button variant="primary" type="submit" form="new-activity-form">Submit</Button>
      </StickyBar>
      <StandardPage
        width="form"
        header={
          <PageHeader
            title="New activity"
            titleId="new-activity-title"
            back="/candidates"
            crumbs={[{ label: "Candidates", to: "/candidates" }, { label: c.name }, { label: "Activity" }]}
            actions={
              <>
                <Button variant="secondary" onClick={() => setConfirmCancel(true)}>Cancel</Button>
                <Button variant="primary" type="submit" form="new-activity-form">Submit</Button>
              </>
            }
          />
        }
      >
        <form id="new-activity-form" onSubmit={submit} noValidate style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <Card padded>
            <div className="otto-contact flex flex-wrap items-center gap-x-4 gap-y-3">
              <strong>{c.name}</strong>
              <a href={`mailto:${c.email}`}><Icon name="mail" size={18} />{c.email}</a>
              <a href={`tel:${c.phone.replace(/\D/g, "")}`}><Icon name="phone" size={18} />{c.phone}</a>
              <a href="#resume" onClick={(e) => { e.preventDefault(); toast.info(`${c.name}'s resume would download here`); }}><Icon name="download" size={18} />Resume</a>
            </div>
          </Card>

          <div className={nudge ? "otto-nudge" : undefined} onFocusCapture={() => setNudge(false)} onPointerDownCapture={() => setNudge(false)}>
          <Card title="Attach a requisition" id="sec-requisition">
            <Autocomplete<Requisition>
              id="requisition"
              searchOnly
              label="Requisition"
              required
              helper="Search by title, client or AM. The job summary and screening questions open beside the form."
              error={errors.req}
              options={REQUISITIONS}
              value={req}
              onChange={(r) => { setReq(r); clear("req"); ai.start(r?.questions.length ? r.id : null); if (r) setPanelOpen(true); }}
              getKey={(r) => r.id}
              getLabel={(r) => r.title}
              getSearchText={(r) => `${r.title} ${r.client} ${r.am} ${r.hm} ${r.id}`}
              renderOption={(r, q) => (
                <span>
                  <span className="otto-combobox__option-title">{highlight(r.title, q)}</span>
                  <span className="otto-combobox__option-sub">{highlight(r.client, q)}</span>
                  <span className="otto-combobox__option-meta">AM: <Avatar name={r.am} size="xs" />{highlight(r.am, q)} · HM: {highlight(r.hm, q)}</span>
                </span>
              )}
            />
          </Card>
          </div>

          <Card title="Candidate Details" id="sec-candidate">
            <RadioGroup label="In the job market?" name="in-market" required inline options={YES_NO} value={inMarket} error={errors.inMarket} onChange={(v) => { setInMarket(v); clear("inMarket"); }} />
            <div className="otto-field-row">
              <Select id="country" label="Country" required emptyOption options={COUNTRIES} value={country} error={errors.country} onChange={(e) => { setCountry(e.target.value); clear("country"); }} />
              <Input id="city" label="City/region" required value={city} error={errors.city} onChange={(e) => { setCity(e.target.value); clear("city"); }} />
            </div>
            <RadioGroup label="Willing to relocate?" name="relocate" inline value={relocate} onChange={setRelocate} options={RELOCATE_OPTIONS} />
            {relocate === "cities" && (
              <div className="flex flex-col gap-3">
                {cities.map((v, i) => (
                  <div key={i} className="flex items-end gap-2">
                    <div style={{ flex: 1 }}>
                      <Input id={`reloc-city-${i}`} label={`Relocation city ${i + 1}`} value={v} error={i === 0 ? errors.cities : undefined} onChange={(e) => { setCities((cs) => cs.map((x, j) => (j === i ? e.target.value : x))); clear("cities"); }} />
                    </div>
                    {i > 0 && <IconButton icon="close" label={`Remove city ${i + 1}`} onClick={() => setCities((cs) => cs.filter((_, j) => j !== i))} />}
                  </div>
                ))}
                <Button variant="secondary" size="sm" icon="add" disabled={cities.length >= MAX_CITIES} onClick={() => setCities((cs) => [...cs, ""])} style={{ alignSelf: "flex-start" }}>New city</Button>
                <p className="otto-field__help">Up to {MAX_CITIES} cities.</p>
              </div>
            )}
          </Card>

          {jobs.map((j, i) => (
            <Card
              key={i}
              id={`sec-job-${i}`}
              title={`Job details (${i + 1})`}
              actions={jobs.length > 1 ? <IconButton icon="delete" label={`Remove job ${i + 1}`} onClick={() => setJobs((js) => js.filter((_, k) => k !== i))} /> : undefined}
            >
              <div className="otto-field-row">
                <Input label="Job title" value={j.title} onChange={(e) => setJob(i, { title: e.target.value })} />
                <Input label="Company" value={j.company} onChange={(e) => setJob(i, { company: e.target.value })} />
              </div>
              <Checkbox label="Currently works here" checked={j.current} onChange={(e) => setJob(i, { current: e.target.checked })} />
              <RateFields
                idPrefix={`job-${i}`}
                currency={j.currency} rate={j.rate} unit={j.unit} notProvided={j.notProvided}
                error={errors[`job-${i}-rate`]}
                onChange={(patch) => { setJob(i, patch); if (patch.rate !== undefined || patch.notProvided) clear(`job-${i}-rate`); }}
              />
              <div className="flex flex-wrap items-end gap-4">
                <div className="flex items-end gap-2">
                  <div style={{ width: 120 }}><Input label="Length" type="number" min={0} inputMode="numeric" value={j.length} onChange={(e) => setJob(i, { length: e.target.value })} /></div>
                  <div style={{ width: 120 }}><Select label="Length unit" hideLabel options={LENGTH_UNITS} value={j.lengthUnit} onChange={(e) => setJob(i, { lengthUnit: e.target.value })} /></div>
                </div>
                <RadioGroup label="Job type" name={`job-type-${i}`} inline options={JOB_TYPES} value={j.type} onChange={(v) => setJob(i, { type: v })} />
              </div>
              <Textarea
                label="Contributions and responsibilities"
                rows={5}
                value={j.duties}
                onChange={(e) => setJob(i, { duties: e.target.value })}
                helper={<>Cover what they were hired to do, what they were individually responsible for, and which technologies they used.</>}
              />
            </Card>
          ))}
          <Button variant="secondary" icon="add" disabled={jobs.length >= MAX_JOBS} onClick={() => setJobs((js) => [...js, emptyJob()])} style={{ alignSelf: "flex-start" }}>Another job</Button>

          <Card title="Next Opportunity" id="sec-next">
            <RadioGroup label="Job type" name="notice" options={NOTICE_OPTIONS} value={notice} onChange={setNotice} />
            <div style={{ maxWidth: 320 }}>
              <Input id="availability" label="Start availability" required type="date" value={availability} error={errors.availability} onChange={(e) => { setAvailability(e.target.value); clear("availability"); }} />
            </div>
            <div className="otto-field">
              <span className="otto-label">Workplace preference</span>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {WORKPLACES.map((w) => (
                  <Checkbox key={w} label={w} checked={workplace.includes(w)} onChange={() => setWorkplace((x) => (x.includes(w) ? x.filter((y) => y !== w) : [...x, w]))} />
                ))}
              </div>
            </div>
            <RateFields
              idPrefix="next"
              currency={next.currency} rate={next.rate} unit={next.unit} notProvided={next.notProvided}
              error={errors["next-rate"]}
              onChange={(patch) => { setNext((n) => ({ ...n, ...patch })); if (patch.rate !== undefined || patch.notProvided) clear("next-rate"); }}
            />
          </Card>

          <Card title="Recruiter Notes" id="sec-notes">
            <Textarea label="Note" rows={4} value={recruiterNotes} onChange={(e) => setRecruiterNotes(e.target.value)} />
          </Card>

        </form>
      </StandardPage>

      <SideSheet open={panelOpen} onClose={() => setPanelOpen(false)} title="Attached requisition" bare motion backdrop={ai.phase !== "done" && <AiWaves key={req?.id} leaving={ai.phase === "answer"} />}>
        {panel}
      </SideSheet>

      <Dialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Discard this activity?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmCancel(false)}>Keep editing</Button>
            <Button variant="destructive" onClick={() => navigate("/candidates")}>Discard</Button>
          </>
        }
      >
        <p>What you've entered, including the attached requisition, won't be saved.</p>
      </Dialog>
    </>
  );
}
