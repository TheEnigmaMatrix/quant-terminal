"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Briefcase,
  Check,
  Copy,
  Mail,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { OUTREACH_TEMPLATES } from "@/lib/roadmap-data";
import type {
  ApplicationChannel,
  ApplicationStatus,
  DashboardSnapshot,
} from "@/lib/types";

interface InternshipsCrmViewProps {
  snapshot: DashboardSnapshot;
  onAddApplication: (payload: {
    company: string;
    role: string;
    channel: ApplicationChannel;
    contact_name: string;
    contact_info: string;
    status: ApplicationStatus;
    notes: string;
  }) => Promise<void>;
  onUpdateApplication: (payload: {
    id: number;
    status: ApplicationStatus;
  }) => Promise<void>;
  onDeleteApplication: (id: number) => Promise<void>;
}

const CHANNEL_LABEL: Record<ApplicationChannel, string> = {
  cold_email: "Cold Email (40%)",
  alumni_referral: "IITJ Alumni (30%)",
  portal: "Portal (30%)",
};

export function InternshipsCrmView({
  snapshot,
  onAddApplication,
  onUpdateApplication,
  onDeleteApplication,
}: InternshipsCrmViewProps) {
  const { applications, today } = snapshot;
  const [showForm, setShowForm] = useState(false);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("Quant / ML Intern (Summer 2027)");
  const [channel, setChannel] = useState<ApplicationChannel>("cold_email");
  const [contactName, setContactName] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("target");
  const [notes, setNotes] = useState("");

  // Template personalization state
  const [tplName, setTplName] = useState("Alex");
  const [tplCompany, setTplCompany] = useState("AlphaTech");
  const [tplRole, setTplRole] = useState("Quant Research Intern");
  const [tplLink, setTplLink] = useState("github.com/TheEnigmaMatrix/backtester");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const sentApps = applications.filter((a) => a.status !== "target");
  const followUpsDue = applications.filter(
    (a) =>
      (a.status === "applied" || a.status === "follow_up") &&
      a.follow_up_date !== null &&
      a.follow_up_date <= today.date
  );
  const interviews = applications.filter(
    (a) => a.status === "interviewing" || a.status === "offer"
  );

  const coldCount = sentApps.filter((a) => a.channel === "cold_email").length;
  const alumniCount = sentApps.filter(
    (a) => a.channel === "alumni_referral"
  ).length;
  const portalCount = sentApps.filter((a) => a.channel === "portal").length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim()) return;
    await onAddApplication({
      company: company.trim(),
      role: role.trim(),
      channel,
      contact_name: contactName.trim(),
      contact_info: contactInfo.trim(),
      status,
      notes: notes.trim(),
    });
    setCompany("");
    setContactName("");
    setContactInfo("");
    setNotes("");
    setShowForm(false);
  };

  const formatTemplate = (raw: string) =>
    raw
      .replaceAll("[Name]", tplName || "[Name]")
      .replaceAll("[Company]", tplCompany || "[Company]")
      .replaceAll("[Firm]", tplCompany || "[Firm]")
      .replaceAll("[Role]", tplRole || "[Role]")
      .replaceAll("[GitHub / Live Link]", tplLink || "[GitHub / Live Link]")
      .replaceAll("[Link]", tplLink || "[Link]");

  const copyTemplate = async (id: string, raw: string) => {
    await navigator.clipboard.writeText(formatTemplate(raw));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-5">
      {/* KPI Header */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="whoop-card rounded-2xl p-4">
          <div className="whoop-label">Target List (Jan 15 Gate)</div>
          <div className="mt-1 font-mono text-2xl font-bold text-white">
            {applications.length}{" "}
            <span className="text-xs font-normal text-[#8B98A8]">/ 100+</span>
          </div>
          <div className="text-[11px] text-[#8B98A8]">Startups, Fintechs, Quant</div>
        </div>
        <div className="whoop-card rounded-2xl p-4">
          <div className="whoop-label text-[#00A8FF]">Sent (Jan 16 – Mar 31)</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#00A8FF]">
            {sentApps.length}{" "}
            <span className="text-xs font-normal text-[#8B98A8]">/ 150–250</span>
          </div>
          <div className="text-[11px] text-[#8B98A8]">
            Cold {coldCount} • Alumni {alumniCount} • Portal {portalCount}
          </div>
        </div>
        <div className="whoop-card rounded-2xl p-4">
          <div className="whoop-label text-[#FFD60A]">7–10d Follow-Ups Due</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#FFD60A]">
            {followUpsDue.length}
          </div>
          <div className="text-[11px] text-[#8B98A8]">Polite single follow-up</div>
        </div>
        <div className="whoop-card rounded-2xl p-4">
          <div className="whoop-label text-[#16E668]">Interviews / Offers</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#16E668]">
            {interviews.length}
          </div>
          <div className="text-[11px] text-[#8B98A8]">
            Gate 1 Signed by Apr 15, 2027
          </div>
        </div>
      </div>

      {/* Application Tracker Table */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-[#00A8FF]" />
            <div>
              <div className="whoop-label">Summer 2027 & 2028 Pipeline</div>
              <h2 className="text-sm font-bold text-white">
                Application & Referral CRM
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00A8FF] px-4 py-2 text-xs font-bold text-[#07090C] transition hover:bg-[#33BAFF]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Company Target
          </button>
        </div>

        {showForm && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            onSubmit={handleSubmit}
            className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#07090C] p-4 md:grid-cols-3"
          >
            <input
              type="text"
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company (e.g., AlphaGrep, Estee, QRT)"
              className="rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none focus:border-[#00A8FF]"
            />
            <input
              type="text"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Role"
              className="rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none focus:border-[#00A8FF]"
            />
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as ApplicationChannel)}
              className="rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none"
            >
              <option value="cold_email">Cold Email (40%)</option>
              <option value="alumni_referral">IITJ Alumni Referral (30%)</option>
              <option value="portal">Portal (30%)</option>
            </select>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Contact Name (Founder / IITJ Alum)"
              className="rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none"
            />
            <input
              type="text"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="Email / LinkedIn / Portal URL"
              className="rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
              className="rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none"
            >
              <option value="target">Target (Queued)</option>
              <option value="applied">Applied</option>
              <option value="follow_up">Follow-Up</option>
              <option value="interviewing">Interviewing</option>
              <option value="offer">Offer Signed</option>
            </select>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Pitch angle / attached project notes"
              className="rounded-lg border border-white/10 bg-[#10151C] px-3 py-2 text-xs text-white outline-none md:col-span-2"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#8B98A8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#16E668] px-4 py-1.5 text-xs font-bold text-[#07090C]"
              >
                Save Target
              </button>
            </div>
          </motion.form>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-wider text-[#8B98A8]">
                <th className="py-2.5 pr-3">Company & Role</th>
                <th className="px-3 py-2.5">Channel</th>
                <th className="px-3 py-2.5">Contact</th>
                <th className="px-3 py-2.5">Dates</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="py-2.5 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-3">
                    <div className="font-bold text-white">{app.company}</div>
                    <div className="text-[11px] text-[#8B98A8]">{app.role}</div>
                    {app.notes && (
                      <div className="mt-0.5 text-[11px] text-[#64748B]">
                        {app.notes}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3 text-[11px] text-[#C4CED9]">
                    {CHANNEL_LABEL[app.channel]}
                  </td>
                  <td className="px-3 py-3">
                    <div className="text-[#E2E8F0]">{app.contact_name || "—"}</div>
                    <div className="text-[11px] text-[#8B98A8]">
                      {app.contact_info}
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono text-[11px] text-[#8B98A8]">
                    <div>Applied: {app.date_applied ?? "—"}</div>
                    <div>Follow-up: {app.follow_up_date ?? "—"}</div>
                  </td>
                  <td className="px-3 py-3">
                    <select
                      value={app.status}
                      onChange={(e) =>
                        onUpdateApplication({
                          id: app.id,
                          status: e.target.value as ApplicationStatus,
                        })
                      }
                      className="rounded-lg border border-[#22262C] bg-[#08090A] px-2 py-1 text-[11px] font-bold text-white outline-none"
                    >
                      <option value="target">Target</option>
                      <option value="applied">Applied</option>
                      <option value="follow_up">Follow-up</option>
                      <option value="interviewing">Interviewing</option>
                      <option value="offer">Offer</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteApplication(app.id)}
                      className="rounded-lg p-1.5 text-[#8B98A8] hover:bg-white/10 hover:text-[#FF3B30]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Outreach Templates */}
      <div className="whoop-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-[#FFD60A]" />
            <div>
              <div className="whoop-label">Roadmap Section 6.1 & 7</div>
              <h3 className="text-sm font-bold text-white">
                Outreach Templates (Live Auto-Fill)
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
              placeholder="Recipient Name"
              className="w-28 rounded-lg border border-white/10 bg-[#0A0E13] px-2.5 py-1.5 text-xs text-white outline-none"
            />
            <input
              type="text"
              value={tplCompany}
              onChange={(e) => setTplCompany(e.target.value)}
              placeholder="Company"
              className="w-32 rounded-lg border border-white/10 bg-[#0A0E13] px-2.5 py-1.5 text-xs text-white outline-none"
            />
            <input
              type="text"
              value={tplRole}
              onChange={(e) => setTplRole(e.target.value)}
              placeholder="Role"
              className="w-36 rounded-lg border border-white/10 bg-[#0A0E13] px-2.5 py-1.5 text-xs text-white outline-none"
            />
            <input
              type="text"
              value={tplLink}
              onChange={(e) => setTplLink(e.target.value)}
              placeholder="Project Link"
              className="w-44 rounded-lg border border-white/10 bg-[#0A0E13] px-2.5 py-1.5 text-xs text-white outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {OUTREACH_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col justify-between rounded-xl border border-[#22262C] bg-[#08090A] p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#00A8FF]">
                    <Users className="h-3 w-3" />
                    {tpl.cadence}
                  </span>
                </div>
                <h4 className="mt-1 text-xs font-bold text-white">{tpl.title}</h4>
                <p className="mt-2.5 text-xs leading-relaxed text-[#C4CED9]">
                  {formatTemplate(tpl.body)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyTemplate(tpl.id, tpl.body)}
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/10"
              >
                {copiedId === tpl.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#16E668]" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Personalized Message
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
