import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Autocomplete, Avatar, Button, Card, Checkbox, Dialog, EmptyState, Icon, IconButton, Input, Notice, PageHeader, RadioGroup, Select, SideSheet, StandardPage, StickyBar, Tabs, Tag, Tags, Textarea, highlight, useSheetRoom, useToast,
} from "../../components/ds";
import { useRole } from "../../roles/roles";
import { CANDIDATES, REQUISITIONS, type Requisition } from "../../data/sample";
import { BranchSwitch } from "../../branching/BranchContext";

const ACTIVITY_TYPES = ["Candidate profile (CPF)", "Call", "Note", "Submittal", "Interview"];
const COUNTRIES = ["Canada", "India", "Mexico", "United Kingdom", "United States"];
const RELATIONSHIPS = ["Manager", "Peer", "Direct report", "Client"];
const MAX_CITIES = 3;
const MAX_REFERENCES = 3;
const YES_NO = [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }];

interface Reference { name: string; relationship: string; email: string; phone: string }
const emptyReference = (): Reference => ({ name: "", relationship: "", email: "", phone: "" });
type Errors = Record<string, string>;

/* ---------- Right-hand panel variants (see branching/branches.ts) ---------- */

function ReqHeader({ req }: { req: Requisition }) {
  return (
    <div className="otto-section">
      <h3>Attached requisition</h3>
      <span className="otto-chip otto-chip--lg" style={{ alignSelf: "flex-start" }}>{req.title}</span>
      <span className="otto-body-lg">{req.client}</span>
      <span className="otto-meta"><span>AM: {req.am}</span><span>HM: {req.hm}</span></span>
    </div>
  );
}

function Questions({ req }: { req: Requisition }) {
  return (
    <ol className="otto-qlist">
      {req.questions.map((q) => (
        <li key={q.topic}><b>{q.topic}:</b> “{q.question}” <i>Listen for: {q.listenFor}</i></li>
      ))}
    </ol>
  );
}

function PanelSummary({ req }: { req: Requisition }) {
  return (
    <div>
      <ReqHeader req={req} />
      <div className="otto-section">
        <h3>What's this job really about?</h3>
        <p>{req.summary}</p>
        <h3>Screening questions</h3>
        <Questions req={req} />
      </div>
    </div>
  );
}

function PanelTabs({ req }: { req: Requisition }) {
  const [tab, setTab] = useState("summary");
  return (
    <div>
      <ReqHeader req={req} />
      <div className="otto-section">
        <Tabs
          label="Requisition help"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "summary", label: "Summary", content: <p style={{ lineHeight: 1.6 }}>{req.summary}</p> },
            { id: "questions", label: "Questions", content: <Questions req={req} /> },
            {
              id: "details",
              label: "Details",
              content: (
                <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "8px 16px", margin: 0 }}>
                  {[["Location", req.location], ["Type", req.type], ["Pay", req.pay], ["CPFs", String(req.cpfs)], ["Submittals", String(req.submittals)]].map(([k, v]) => (
                    <div key={k} style={{ display: "contents" }}><dt className="otto-muted">{k}</dt><dd style={{ margin: 0 }}>{v}</dd></div>
                  ))}
                </dl>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}

function PanelChecklist({ req, onAddToNotes }: { req: Requisition; onAddToNotes: (text: string) => void }) {
  const [asked, setAsked] = useState<string[]>([]);
  const toggle = (t: string) => setAsked((a) => (a.includes(t) ? a.filter((x) => x !== t) : [...a, t]));
  return (
    <div>
      <ReqHeader req={req} />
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
  const { can } = useRole();
  const canRefs = can("references.complete");

  // Activity
  const [type, setType] = useState("");
  const [date, setDate] = useState("2026-11-09");
  const [notes, setNotes] = useState("");

  // Candidate details. Country and city are pre-filled from the candidate's location.
  const [inMarket, setInMarket] = useState("");
  const [why, setWhy] = useState("");
  const [looking, setLooking] = useState("");
  const [country, setCountry] = useState(c.location.endsWith(", TX") || /, [A-Z]{2}$/.test(c.location) ? "United States" : "");
  const [city, setCity] = useState(c.location.split(",")[0]!.trim());
  const [relocate, setRelocate] = useState("");
  const [cities, setCities] = useState<string[]>([""]);
  const [education, setEducation] = useState(c.education);

  // Current job. Role and company are pre-filled by splitting the candidate's current role.
  const [role, setRole] = useState(c.currentRole.split(",")[0]!.trim());
  const [company, setCompany] = useState(c.currentRole.split(",").slice(1).join(",").trim());
  const [pay, setPay] = useState("");
  const [duties, setDuties] = useState("");
  const [jobStart, setJobStart] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeEnd, setNoticeEnd] = useState("");

  // Next opportunity. The start date follows the notice end date until someone sets it themselves.
  const [wantPay, setWantPay] = useState(c.desiredPay);
  const [target, setTarget] = useState("");
  const [nextStart, setNextStart] = useState("2026-12-01");
  const [nextStartTouched, setNextStartTouched] = useState(false);
  const [years, setYears] = useState("");
  const startFromNotice = notice === "yes" && !!noticeEnd && !nextStartTouched;
  const startDate = startFromNotice ? noticeEnd : nextStart;

  // References (recruiters only)
  const [refs, setRefs] = useState<Reference[]>([emptyReference()]);
  const setRef = (i: number, patch: Partial<Reference>) => setRefs((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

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
    if (!city.trim()) found.push(["city", "city", "Enter the city the candidate is in."]);
    if (relocate === "cities" && !cities.some((x) => x.trim())) found.push(["cities", "reloc-city-0", "Enter at least one city, or choose anywhere."]);
    if (canRefs) {
      const i = refs.findIndex((r) => !r.name.trim() || !r.relationship || !r.email.trim());
      if (i >= 0) {
        const r = refs[i]!;
        const field = !r.name.trim() ? "name" : !r.relationship ? "relationship" : "email";
        const msg = field === "name" ? "Enter the reference's name." : field === "relationship" ? "Choose how the reference knows the candidate." : "Enter an email address so the reference can be reached.";
        found.push([`ref-${i}-${field}`, `ref-${i}-${field}`, msg]);
      }
    }
    if (!type) found.push(["type", "activity-type", "Choose the type of activity you're logging."]);
    if (!notes.trim()) found.push(["notes", "activity-notes", "Add a few words about what happened, so the next person has context."]);
    setErrors(Object.fromEntries(found.map(([k, , m]) => [k, m])));
    if (found.length) {
      document.getElementById(found[0]![1])?.focus();
      return;
    }
    toast.success(`Activity logged and attached to ${req!.title}`);
    navigate(`/candidates/${c.id}`);
  };

  const panel = req ? (
    req.questions.length ? (
      <BranchSwitch
        feature="req-panel"
        variants={{
          "req-panel-summary": <PanelSummary req={req} />,
          "req-panel-tabs": <PanelTabs req={req} />,
          "req-panel-checklist": <PanelChecklist req={req} onAddToNotes={(t) => setNotes((n) => (n ? `${n}\n${t}` : t))} />,
        }}
      />
    ) : (
      <div><ReqHeader req={req} /><div className="otto-section"><p className="otto-muted">A summary and screening questions haven't been written for this requisition yet.</p></div></div>
    )
  ) : (
    <EmptyState icon="badge" title="No requisition attached" text="Attach one to see a plain-language summary of the job and screening questions for this call." />
  );

  return (
    <>
      <StickyBar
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
        header={
          <PageHeader
            title="New activity"
            titleId="new-activity-title"
            back={`/candidates/${c.id}`}
            crumbs={[{ label: "Candidates", to: "/candidates" }, { label: c.name, to: `/candidates/${c.id}` }, { label: "Activity" }]}
            actions={
              <>
                {req && <Button variant="secondary" icon="badge" onClick={() => setPanelOpen(true)}>View requisition</Button>}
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
              <Link to={`/candidates/${c.id}`}><Icon name="download" size={18} />Resume</Link>
            </div>
          </Card>

          <Card title="Requisition" id="sec-requisition">
            <Autocomplete<Requisition>
              id="requisition"
              label="Requisition"
              required
              helper="Search by title, client or AM. The job summary and screening questions open beside the form."
              error={errors.req}
              options={REQUISITIONS}
              value={req}
              onChange={(r) => { setReq(r); clear("req"); if (r) setPanelOpen(true); }}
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

          <Card title="Candidate Details" id="sec-candidate">
            <RadioGroup label="Is the candidate in the job market?" name="in-market" required inline options={YES_NO} value={inMarket} error={errors.inMarket} onChange={(v) => { setInMarket(v); clear("inMarket"); }} />
            {inMarket === "yes" && (
              <>
                <Textarea label="Why they're in the market" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} />
                <Textarea label="What they're looking for" rows={3} value={looking} onChange={(e) => setLooking(e.target.value)} />
              </>
            )}
            <div className="otto-field-row">
              <Select id="country" label="Country" required emptyOption options={COUNTRIES} value={country} error={errors.country} onChange={(e) => { setCountry(e.target.value); clear("country"); }} />
              <Input id="city" label="City" required value={city} error={errors.city} onChange={(e) => { setCity(e.target.value); clear("city"); }} />
            </div>
            <RadioGroup
              label="Willing to relocate?"
              name="relocate"
              value={relocate}
              onChange={setRelocate}
              options={[{ value: "no", label: "No" }, { value: "cities", label: "Yes, to specific cities" }, { value: "anywhere", label: "Yes, anywhere" }]}
            />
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
            <Select label="Education" emptyOption options={["BS, Computer Engineering", "BS, Electrical Engineering", "BS, Computer Science", "MS, Computer Engineering", "MS, Electrical Engineering", "Other"]} value={education} onChange={(e) => setEducation(e.target.value)} />
            <div className="otto-field">
              <span className="otto-label">Skill sets</span>
              <Tags>{c.skills.map((s) => <Tag key={s}>{s}</Tag>)}</Tags>
            </div>
          </Card>

          <Card title="Current Job" id="sec-current-job">
            <div className="otto-field-row">
              <Input label="Role" value={role} onChange={(e) => setRole(e.target.value)} />
              <Input label="Company" value={company} onChange={(e) => setCompany(e.target.value)} />
            </div>
            <div className="otto-field-row">
              <Input label="Pay" value={pay} onChange={(e) => setPay(e.target.value)} helper="Annual salary or hourly rate." />
              <Input label="Start date" type="date" value={jobStart} onChange={(e) => setJobStart(e.target.value)} />
            </div>
            <Textarea label="Responsibilities" rows={4} value={duties} onChange={(e) => setDuties(e.target.value)} />
            <RadioGroup label="Do they have to give notice?" name="notice" inline options={YES_NO} value={notice} onChange={setNotice} />
            {notice === "yes" && <Input label="Notice end date" type="date" value={noticeEnd} onChange={(e) => setNoticeEnd(e.target.value)} />}
          </Card>

          <Card title="Next Opportunity" id="sec-next">
            <div className="otto-field-row">
              <Input label="What they want to make" value={wantPay} onChange={(e) => setWantPay(e.target.value)} helper="Annual salary or hourly rate." />
              <Input label="Role they're targeting" value={target} onChange={(e) => setTarget(e.target.value)} />
            </div>
            <div className="otto-field-row">
              <Input
                label="When they can start"
                type="date"
                value={startDate}
                onChange={(e) => { setNextStart(e.target.value); setNextStartTouched(true); }}
                helper={startFromNotice ? "Filled in from the notice end date. Change it if they can start sooner or later." : undefined}
              />
              <Input label="Years of experience" type="number" min={0} max={60} inputMode="numeric" value={years} onChange={(e) => setYears(e.target.value)} />
            </div>
          </Card>

          <Card title="References" id="sec-references">
            {!canRefs && <Notice icon="info">A recruiter completes references. They're required before this candidate can be submitted to a client.</Notice>}
            {refs.map((r, i) => (
              <fieldset key={i} className="flex flex-col gap-4" style={{ border: 0, margin: 0, padding: 0 }} disabled={!canRefs}>
                <legend className="otto-label" style={{ marginBottom: 8 }}>Reference {i + 1}</legend>
                <div className="otto-field-row">
                  <Input id={`ref-${i}-name`} label="Name" required={canRefs} value={r.name} error={errors[`ref-${i}-name`]} onChange={(e) => { setRef(i, { name: e.target.value }); clear(`ref-${i}-name`); }} />
                  <Select id={`ref-${i}-relationship`} label="How they know the candidate" required={canRefs} emptyOption options={RELATIONSHIPS} value={r.relationship} error={errors[`ref-${i}-relationship`]} onChange={(e) => { setRef(i, { relationship: e.target.value }); clear(`ref-${i}-relationship`); }} />
                </div>
                <div className="otto-field-row">
                  <Input id={`ref-${i}-email`} label="Email" type="email" required={canRefs} value={r.email} error={errors[`ref-${i}-email`]} onChange={(e) => { setRef(i, { email: e.target.value }); clear(`ref-${i}-email`); }} />
                  <Input label="Phone" type="tel" value={r.phone} onChange={(e) => setRef(i, { phone: e.target.value })} />
                </div>
                {i > 0 && canRefs && <Button variant="secondary" size="sm" onClick={() => setRefs((x) => x.filter((_, j) => j !== i))} style={{ alignSelf: "flex-start" }}>Remove reference {i + 1}</Button>}
              </fieldset>
            ))}
            {canRefs && <Button variant="secondary" size="sm" icon="add" disabled={refs.length >= MAX_REFERENCES} onClick={() => setRefs((x) => [...x, emptyReference()])} style={{ alignSelf: "flex-start" }}>New reference</Button>}
          </Card>

          <Card title="Activity" id="sec-activity">
            <div className="otto-field-row">
              <Select id="activity-type" label="Activity type" required emptyOption options={ACTIVITY_TYPES} value={type} onChange={(e) => { setType(e.target.value); clear("type"); }} error={errors.type} />
              <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <Textarea id="activity-notes" label="Notes" required rows={5} value={notes} onChange={(e) => { setNotes(e.target.value); clear("notes"); }} error={errors.notes} />
          </Card>

        </form>
      </StandardPage>

      <SideSheet open={panelOpen} onClose={() => setPanelOpen(false)} title={req ? req.title : "Requisition"}>
        <Notice>Requisition summary and screening questions use AI. Check for accuracy.</Notice>
        {panel}
      </SideSheet>

      <Dialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Discard this activity?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmCancel(false)}>Keep editing</Button>
            <Button variant="destructive" onClick={() => navigate(`/candidates/${c.id}`)}>Discard</Button>
          </>
        }
      >
        <p>What you've entered, including the attached requisition, won't be saved.</p>
      </Dialog>
    </>
  );
}
