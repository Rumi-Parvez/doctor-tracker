"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RegistrationPoint } from "@/types";
import { formatDate } from "@/lib/utils";

export const CHART_COLORS = ["#0f766e", "#14b8a6", "#84cc16", "#f59e0b", "#6366f1", "#ec4899", "#0ea5e9"];

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e2e8f0",
  boxShadow: "0 12px 30px -18px rgba(15,23,42,0.35)",
  fontSize: 12,
  padding: "8px 12px",
};

const axisProps = {
  tick: { fontSize: 10, fill: "#94a3b8" },
  axisLine: false,
  tickLine: false,
};

export function RegistrationTrendChart({ data }: { data: RegistrationPoint[] }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <defs>
            <linearGradient id="patientsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="doctorsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#84cc16" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#84cc16" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 6" stroke="#eef2f1" vertical={false} />
          <XAxis
            dataKey="date"
            {...axisProps}
            tickFormatter={(value: string) => formatDate(value, { month: "short", day: "numeric" })}
            minTickGap={24}
          />
          <YAxis {...axisProps} allowDecimals={false} width={34} />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(value) => formatDate(value as string)}
            formatter={(value, name) => [String(value), name === "patients" ? "Patients" : "Doctors"]}
          />
          <Area type="monotone" dataKey="patients" stroke="#0d9488" strokeWidth={2.4} fill="url(#patientsFill)" activeDot={{ r: 4 }} />
          <Area type="monotone" dataKey="doctors" stroke="#84cc16" strokeWidth={2} fill="url(#doctorsFill)" activeDot={{ r: 3 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PatientsPerDoctorChart({ data }: { data: { doctorName: string; patientCount: number }[] }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 6" stroke="#eef2f1" horizontal={false} />
          <XAxis type="number" {...axisProps} allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="doctorName"
            {...axisProps}
            width={112}
            tickFormatter={(value: string) => (value.length > 16 ? `${value.slice(0, 15)}…` : value)}
          />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f0fdfa" }} formatter={(value) => [`${value} patients`, "Assigned"]} />
          <Bar dataKey="patientCount" fill="#0f766e" radius={[0, 6, 6, 0]} barSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SpecializationDonut({ data }: { data: { specialization: string; count: number }[] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  return (
    <div className="relative h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="count" nameKey="specialization" innerRadius={58} outerRadius={88} paddingAngle={3} strokeWidth={2} stroke="#fff">
            {data.map((entry, index) => (
              <Cell key={entry.specialization} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => [String(value), String(name)]} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold text-slate-900">{total}</span>
        <span className="text-[10px] tracking-wide text-slate-400 uppercase">Doctors</span>
      </div>
    </div>
  );
}

export function ArticleStatusChart({ data }: { data: { name: string; value: number; color: string }[] }) {
  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 6, left: -24, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 6" stroke="#eef2f1" vertical={false} />
          <XAxis dataKey="name" {...axisProps} />
          <YAxis {...axisProps} allowDecimals={false} width={34} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f0fdfa" }} formatter={(value) => [String(value), "Articles"]} />
          <Bar dataKey="value" radius={[7, 7, 0, 0]} barSize={34}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PatientTrendChart({ data }: { data: { date: string; count: number }[] }) {
  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: -24, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 6" stroke="#eef2f1" vertical={false} />
          <XAxis
            dataKey="date"
            {...axisProps}
            tickFormatter={(value: string) => formatDate(value, { month: "short" })}
            minTickGap={12}
          />
          <YAxis {...axisProps} allowDecimals={false} width={34} />
          <Tooltip contentStyle={tooltipStyle} labelFormatter={(value) => formatDate(value as string, { month: "long", year: "numeric" })} formatter={(value) => [`${value} patients`, "Assigned"]} />
          <Line type="monotone" dataKey="count" stroke="#0f766e" strokeWidth={2.5} dot={{ r: 3, fill: "#0f766e", strokeWidth: 2, stroke: "#fff" }} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CareStatusDonut({ data }: { data: { name: string; value: number; color: string }[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return (
    <div className="relative h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={56} outerRadius={86} paddingAngle={3} strokeWidth={2} stroke="#fff">
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => [String(value), String(name)]} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold text-slate-900">{total}</span>
        <span className="text-[10px] tracking-wide text-slate-400 uppercase">Patients</span>
      </div>
    </div>
  );
}
