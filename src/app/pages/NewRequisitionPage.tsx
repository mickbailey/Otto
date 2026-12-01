import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, Button, Card, Dialog, Icon, Input, PageHeader, RadioGroup, Select, StandardPage, StickyBar, Tag, Tags, Textarea, useToast } from "../../components/ds";
import { ACCOUNTS, CANDIDATES, CONTACTS, EMPLOYEES, REQUISITIONS } from "../../data/sample";

const JOB_TYPES = ["Full-time", "Contract", "Contract-to-hire"];
const ARRANGEMENTS = [{ value: "onsite", label: "On-site" }, { value: "hybrid", label: "Hybrid" }, { value: "remote", label: "Remote" }];
const PAY_TYPES = [{ value: "salary", label: "Annual salary" }, { value: "hourly", label: "Hourly rate" }];
const ACCOUNT_MANAGERS = EMPLOYEES.filter((e) => e.role === "Account Manager").map((e) => e.name);
/** Skills already on candidates, offered as quick picks. */
const SUGGESTED_SKILLS = Array.from(new Set(CANDIDATES.flatMap((c) => c.skills))).sort((a, b) => a.localeCompare(b));
type Errors = Record<string, string>;

/** "125000" -> "$125K", "85" -> "$85" */
function money(v: string, kind: string) {
  const n = Number(v.replace(/[^0-9.]/g, ""));
  return kind === "salary" ? `$${n >= 1000 ? `${Math.round(n / 1000)}K` : n}` : `$${n}`;
}

export function NewRequisitionPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [title, setTitle] = useState("");
  const [client, setClient] = useState("");
  const [type, setType] = useState("");
  const [arrangement, setArrangement] = useState("");
  const [location, setLocation] = useState("");
  const [payType, setPayType] = useState("salary");
  const [payMin, setPayMin] = useState("");
  const [payMax, setPayMax] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillDraft, setSkillDraft] = useState("");
  const [duties, setDuties] = useState("");
  const [years, setYears] = useState("");
  const [am, setAm] = useState("");
  const [hm, setHm] = useState("");
  const [summary, setSummary] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [confirmCancel, setConfirmCancel] = useState(false);

  const clear = (k: string) => setErrors((e) => (e[k] ? { ...e, [k]: "" } : e));
  const contacts = CONTACTS.filter((c) => c.account === client);
  const remote = arrangement === "remote";

  // Choosing a client fills in that account's manager and clears a hiring manager from another client.
  const chooseClient = (name: string) => {
    setClient(name);
    clear("client");
    setAm(ACCOUNTS.find((a) => a.name === name)?.am ?? "");
    setHm("");
  };

  const hasSkill = (s: string) => skills.some((x) => x.toLowerCase() === s.toLowerCase());
  const addSkill = (s: string) => {
    const v = s.trim();
    if (v && !hasSkill(v)) setSkills((x) => [...x, v]);
    setSkillDraft("");
    clear("skills");
  };
  const toggleSkill = (s: string) => {
    setSkills((x) => (hasSkill(s) ? x.filter((y) => y.toLowerCase() !== s.toLowerCase()) : [...x, s]));
    clear("skills");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const min = Number(payMin), max = Number(payMax);
    const found: Array<[string, string, string]> = [];
    if (!title.trim()) found.push(["title", "req-title", "Enter the job title, for example Embedded Systems Engineer."]);
    if (!client) found.push(["client", "req-client", "Choose the client this requisition is for."]);
    if (!type) found.push(["type", "req-type", "Choose the type of employment."]);
    if (!arrangement) found.push(["arrangement", "arrangement-onsite", "Choose where the work happens."]);
    else if (!remote && !location.trim()) found.push(["location", "req-location", "Enter the city and state where the work is."]);
    if (!payMin || !(min > 0)) found.push(["payMin", "req-pay-min", "Enter the lowest pay, as a number."]);
    if (!payMax || !(max > 0)) found.push(["payMax", "req-pay-max", "Enter the highest pay, as a number."]);
    else if (min > 0 && max < min) found.push(["payMax", "req-pay-max", "The highest pay can't be lower than the lowest pay."]);
    if (!skills.length) found.push(["skills", "req-skill", "Add at least one required skill."]);
    if (years === "" || !(Number(years) >= 0)) found.push(["years", "req-years", "Enter the minimum years of experience. Use 0 if none is needed."]);
    if (!am) found.push(["am", "req-am", "Choose the account manager."]);
    setErrors(Object.fromEntries(found.map(([k, , m]) => [k, m])));
    if (found.length) {
      document.getElementById(found[0]![1])?.focus();
      return;
    }
    const id = `REQ-${31300 + REQUISITIONS.length}`;
    REQUISITIONS.unshift({
      id,
      title: title.trim(),
      client,
      location: remote ? "Remote" : location.trim(),
      type,
      pay: `${money(payMin, payType)}–${money(payMax, payType)}${payType === "hourly" ? "/hr" : ""}`,
      am,
      hm,
      skills,
      duties: duties.trim(),
      years: Number(years),
      cpfs: 0,
      submittals: 0,
      status: "Open",
      summary: summary.trim(),
      questions: [],
    });
    toast.success(`${title.trim()} created as ${id}`);
    navigate("/requisitions");
  };

  const unit = payType === "hourly" ? "per hour" : "per year";

  return (
    <>
      <StickyBar width="form" title={title.trim() || "New requisition"} watchId="new-requisition-title">
        <Button variant="secondary" onClick={() => setConfirmCancel(true)}>Cancel</Button>
        <Button variant="primary" type="submit" form="new-requisition-form">Create requisition</Button>
      </StickyBar>
      <StandardPage
        width="form"
        header={
          <PageHeader
            title="New requisition"
            titleId="new-requisition-title"
            back="/requisitions"
            crumbs={[{ label: "Requisitions", to: "/requisitions" }, { label: "New requisition" }]}
            actions={
              <>
                <Button variant="secondary" onClick={() => setConfirmCancel(true)}>Cancel</Button>
                <Button variant="primary" type="submit" form="new-requisition-form">Create requisition</Button>
              </>
            }
          />
        }
      >
        <form id="new-requisition-form" onSubmit={submit} noValidate style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <Card title="Job Details" id="sec-job">
            <Input id="req-title" label="Job title" required value={title} error={errors.title} onChange={(e) => { setTitle(e.target.value); clear("title"); }} />
            <div className="otto-field-row">
              <Select id="req-client" label="Client" required emptyOption options={ACCOUNTS.map((a) => a.name)} value={client} error={errors.client} onChange={(e) => chooseClient(e.target.value)} />
              <Select id="req-type" label="Employment type" required emptyOption options={JOB_TYPES} value={type} error={errors.type} onChange={(e) => { setType(e.target.value); clear("type"); }} />
            </div>
          </Card>

          <Card title="Location" id="sec-location">
            <RadioGroup label="Where does the work happen?" name="arrangement" required inline options={ARRANGEMENTS} value={arrangement} error={errors.arrangement} onChange={(v) => { setArrangement(v); clear("arrangement"); clear("location"); }} />
            {arrangement && !remote && (
              <Input id="req-location" label="City and state" required value={location} error={errors.location} helper="For example, Dallas, TX." onChange={(e) => { setLocation(e.target.value); clear("location"); }} />
            )}
          </Card>

          <Card title="Pay" id="sec-pay">
            <RadioGroup label="Pay is" name="pay-type" inline options={PAY_TYPES} value={payType} onChange={setPayType} />
            <div className="otto-field-row">
              <Input id="req-pay-min" label={`Lowest pay, ${unit}`} required type="number" min={0} inputMode="numeric" value={payMin} error={errors.payMin} onChange={(e) => { setPayMin(e.target.value); clear("payMin"); }} />
              <Input id="req-pay-max" label={`Highest pay, ${unit}`} required type="number" min={0} inputMode="numeric" value={payMax} error={errors.payMax} onChange={(e) => { setPayMax(e.target.value); clear("payMax"); }} />
            </div>
          </Card>

          <Card title="Requirements" id="sec-requirements">
            <div className="flex flex-col gap-3">
              <div className="flex items-end gap-2">
                <div style={{ flex: 1 }}>
                  <Input
                    id="req-skill"
                    label="Skills required"
                    required
                    value={skillDraft}
                    aria-invalid={errors.skills ? true : undefined}
                    aria-describedby="req-skill-msg"
                    onChange={(e) => setSkillDraft(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(skillDraft); } }}
                  />
                </div>
                <Button variant="secondary" disabled={!skillDraft.trim()} onClick={() => addSkill(skillDraft)}>Add skill</Button>
              </div>
              {errors.skills ? (
                <p className="otto-field__error" id="req-skill-msg"><Icon name="error" size={16} />{errors.skills}</p>
              ) : (
                <p className="otto-field__help" id="req-skill-msg">Type a skill and press Enter, or pick from the skills candidates already have.</p>
              )}
              {skills.length > 0 && (
                <Tags>{skills.map((s) => <Tag key={s} onRemove={() => toggleSkill(s)}>{s}</Tag>)}</Tags>
              )}
              <Tags>
                {SUGGESTED_SKILLS.map((s) => <Tag key={s} selected={hasSkill(s)} onClick={() => toggleSkill(s)}>{s}</Tag>)}
              </Tags>
            </div>
            <Textarea label="Day to day" rows={5} value={duties} onChange={(e) => setDuties(e.target.value)} helper="What the person does in a normal week, in plain language." />
            <div style={{ maxWidth: 280 }}>
              <Input id="req-years" label="Minimum years of experience" required type="number" min={0} max={60} inputMode="numeric" value={years} error={errors.years} onChange={(e) => { setYears(e.target.value); clear("years"); }} />
            </div>
          </Card>

          <Card title="Team" id="sec-team">
            <div className="otto-field-row">
              <Select id="req-am" label="Account manager" required emptyOption options={ACCOUNT_MANAGERS} value={am} error={errors.am} helper={client && am ? "Filled in from the client's account." : undefined} onChange={(e) => { setAm(e.target.value); clear("am"); }} />
              {client && contacts.length > 0 ? (
                <Select label="Hiring manager" emptyOption options={contacts.map((c) => ({ value: c.name, label: `${c.name}, ${c.title}` }))} value={hm} onChange={(e) => setHm(e.target.value)} />
              ) : (
                <Input label="Hiring manager" value={hm} onChange={(e) => setHm(e.target.value)} helper={client ? undefined : "Choose a client first to pick from their contacts, or type a name."} />
              )}
            </div>
            {(am || hm) && (
              <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="otto-muted">Working this requisition</span>
                {am && <span className="inline-flex items-center gap-2"><Avatar name={am} size="sm" />{am}</span>}
                {hm && <span className="inline-flex items-center gap-2"><Avatar name={hm} size="sm" />{hm}</span>}
              </p>
            )}
          </Card>

          <Card title="Summary" id="sec-summary">
            <Textarea label="What's this job really about?" rows={5} value={summary} onChange={(e) => setSummary(e.target.value)} helper="Plain language, no jargon. Recruiters read this on calls with candidates." />
          </Card>

        </form>
      </StandardPage>

      <Dialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Discard this requisition?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmCancel(false)}>Keep editing</Button>
            <Button variant="destructive" onClick={() => navigate("/requisitions")}>Discard</Button>
          </>
        }
      >
        <p>What you've entered won't be saved.</p>
      </Dialog>
    </>
  );
}
