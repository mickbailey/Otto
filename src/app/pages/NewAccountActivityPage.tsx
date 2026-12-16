import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Avatar, Button, Card, Dialog, EmptyState, Input, PageHeader, Select, StandardPage, StickyBar, Textarea, useToast } from "../../components/ds";
import { ACCOUNTS, CONTACTS, TODAY_LABEL, accountDetail, type LoggedActivity } from "../../data/sample";
import { useRole } from "../../roles/roles";

const ACTIVITY_TYPES = ["In-person meeting", "Phone call", "Video call"];
const MEETING_TYPES = ["Delivery", "Sales", "Relationship", "Compliance"];
const TODAY = "2026-11-23";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

type Errors = Record<string, string>;

/** "2026-11-23" -> "Nov 23". Parsed by hand so the time zone can't shift the day. */
function shortDate(iso: string) {
  const [, m, d] = iso.split("-");
  return `${MONTHS[Number(m) - 1]} ${Number(d)}`;
}

/** "14:05" -> "2:05 PM". */
function clockTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function NewAccountActivityPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = useRole();
  const account = ACCOUNTS.find((a) => a.id === id);
  const detail = account ? accountDetail(account.id, account.am) : null;

  const contacts = useMemo(() => CONTACTS.filter((c) => c.account === account?.name), [account]);
  const owners = useMemo(() => (account && detail ? [...new Set([account.am, ...detail.team])] : []), [account, detail]);

  const [title, setTitle] = useState("");
  const [type, setType] = useState("");
  const [meetingType, setMeetingType] = useState("");
  const [withName, setWithName] = useState("");
  const [owner, setOwner] = useState(account?.am ?? "");
  const [date, setDate] = useState(TODAY);
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [locationTouched, setLocationTouched] = useState(false);
  const [outcome, setOutcome] = useState("");

  const [errors, setErrors] = useState<Errors>({});
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [nextSteps, setNextSteps] = useState("");
  const [retask, setRetask] = useState("");
  const [retaskError, setRetaskError] = useState("");
  const clear = (k: string) => setErrors((e) => (e[k] ? { ...e, [k]: "" } : e));

  if (!account || !detail) {
    return (
      <div className="otto-page__main">
        <EmptyState title="Account not found" text="It may have been merged or removed." action={<Link to="/accounts" className="otto-btn otto-btn--secondary">Back to accounts</Link>} />
      </div>
    );
  }

  const accountPath = `/accounts/${account.id}`;
  const lead = detail.roles.find((r) => r.role === "Account lead")?.name ?? account.am;
  const contact = contacts.find((c) => c.name === withName);
  const filledLocation = !locationTouched && !!contact;
  const shownLocation = filledLocation ? contact.office : location;

  if (!can("activity.create")) {
    return (
      <div className="otto-page__main">
        <EmptyState title="You can't log activity" text="Ask an account manager or admin to give your role access." action={<Link to={accountPath} className="otto-btn otto-btn--secondary">Back to {account.name}</Link>} />
      </div>
    );
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    // [field key, element id to focus, message], in page order so focus goes to the first problem.
    const found: Array<[string, string, string]> = [];
    if (!title.trim()) found.push(["title", "meeting-title", "Enter a title so the team can find this meeting later."]);
    if (!type) found.push(["type", "activity-type", "Choose the type of activity you're logging."]);
    if (!meetingType) found.push(["meetingType", "meeting-type", "Choose what the meeting was about."]);
    if (!withName) found.push(["withName", "meeting-with", "Choose who you met with."]);
    if (!owner) found.push(["owner", "activity-owner", "Choose who owns this activity."]);
    if (!date) found.push(["date", "meeting-date", "Enter the date of the meeting."]);
    if (!time) found.push(["time", "start-time", "Enter the time the meeting started."]);
    if (!outcome.trim()) found.push(["outcome", "meeting-outcome", "Add a few words about the outcome, so the next person has context."]);
    setErrors(Object.fromEntries(found.map(([k, , m]) => [k, m])));
    if (found.length) {
      document.getElementById(found[0]![1])?.focus();
      return;
    }
    setTaskOpen(true);
  };

  const finish = (withTask: boolean) => {
    if (withTask && !retask) {
      setRetaskError("Choose the date for the next task.");
      document.getElementById("retask-date")?.focus();
      return;
    }
    const logged: LoggedActivity = {
      day: date === TODAY ? TODAY_LABEL : shortDate(date),
      item: { by: owner, verb: "meeting with", with: withName, office: shownLocation.trim() || contact?.office || account.hq, time: clockTime(time), note: outcome.trim() },
    };
    toast.success(withTask ? `Activity logged. Next task is due ${shortDate(retask)}` : "Activity logged");
    navigate(accountPath, { state: { logged } });
  };

  return (
    <>
      <StickyBar
        width="form"
        title={title.trim() || "New activity"}
        watchId="new-account-activity-title"
        meta={<span>{account.name}</span>}
      >
        <Button variant="secondary" onClick={() => setConfirmCancel(true)}>Cancel</Button>
        <Button variant="primary" type="submit" form="new-account-activity-form">Submit</Button>
      </StickyBar>
      <StandardPage
        width="form"
        header={
          <PageHeader
            title="New activity"
            titleId="new-account-activity-title"
            back={accountPath}
            crumbs={[{ label: "Accounts", to: "/accounts" }, { label: account.name, to: accountPath }, { label: "Activity" }]}
            actions={
              <>
                <Button variant="secondary" onClick={() => setConfirmCancel(true)}>Cancel</Button>
                <Button variant="primary" type="submit" form="new-account-activity-form">Submit</Button>
              </>
            }
          />
        }
      >
        <form id="new-account-activity-form" onSubmit={submit} noValidate className="grid gap-6 items-start md:grid-cols-[280px_1fr]">
          <Card title="Associated Account" id="sec-account">
            <div className="flex flex-col gap-1">
              <strong className="otto-body-lg">{account.name}</strong>
              <span className="otto-muted">{account.industry}</span>
            </div>
            <div className="otto-field">
              <span className="otto-label">Account lead</span>
              <span className="flex items-center gap-2"><Avatar name={lead} navy size="sm" />{lead}</span>
            </div>
          </Card>

          <Card title="Meeting Details" id="sec-meeting">
            <Input id="meeting-title" label="Meeting title" required value={title} error={errors.title} onChange={(e) => { setTitle(e.target.value); clear("title"); }} />
            <div className="otto-field-row">
              <Select id="activity-type" label="Activity type" required emptyOption options={ACTIVITY_TYPES} value={type} error={errors.type} onChange={(e) => { setType(e.target.value); clear("type"); }} />
              <Select id="meeting-type" label="Meeting type" required emptyOption options={MEETING_TYPES} value={meetingType} error={errors.meetingType} onChange={(e) => { setMeetingType(e.target.value); clear("meetingType"); }} />
            </div>
            <div className="otto-field-row">
              <Select id="meeting-with" label="Meeting with" required emptyOption options={contacts.map((c) => c.name)} value={withName} error={errors.withName} onChange={(e) => { setWithName(e.target.value); clear("withName"); }} />
              <Select id="activity-owner" label="Activity owner" required emptyOption options={owners} value={owner} error={errors.owner} onChange={(e) => { setOwner(e.target.value); clear("owner"); }} />
            </div>
            <div className="otto-field-row">
              <Input id="meeting-date" label="Meeting date" type="date" required value={date} error={errors.date} onChange={(e) => { setDate(e.target.value); clear("date"); }} />
              <Input id="start-time" label="Start time" type="time" required value={time} error={errors.time} onChange={(e) => { setTime(e.target.value); clear("time"); }} />
            </div>
            <div className="otto-field-row">
              <Input
                id="meeting-location"
                label="Location"
                value={shownLocation}
                onChange={(e) => { setLocation(e.target.value); setLocationTouched(true); }}
                helper={filledLocation ? `Filled in from ${contact!.name}'s office. Change it if you met somewhere else.` : undefined}
              />
            </div>
            <Textarea id="meeting-outcome" label="Meeting outcome" required rows={5} value={outcome} error={errors.outcome} onChange={(e) => { setOutcome(e.target.value); clear("outcome"); }} />
          </Card>
        </form>
      </StandardPage>

      <Dialog
        open={taskOpen}
        onClose={() => setTaskOpen(false)}
        title="Update your task"
        footer={
          <>
            <Button variant="secondary" onClick={() => finish(false)}>Dismiss</Button>
            <Button variant="primary" onClick={() => finish(true)}>Submit</Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Textarea label="Next steps (next task)" rows={3} value={nextSteps} onChange={(e) => setNextSteps(e.target.value)} />
          <Input id="retask-date" label="Re-task" type="date" required value={retask} error={retaskError} onChange={(e) => { setRetask(e.target.value); setRetaskError(""); }} />
        </div>
      </Dialog>

      <Dialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Discard this activity?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmCancel(false)}>Keep editing</Button>
            <Button variant="destructive" onClick={() => navigate(accountPath)}>Discard</Button>
          </>
        }
      >
        <p>What you've entered won't be saved.</p>
      </Dialog>
    </>
  );
}
