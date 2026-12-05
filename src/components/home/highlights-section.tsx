"use client";

const highlights = [
  {
    title: "Strict Role Isolation",
    text: "Administrators oversee operations, doctors see only assigned patients, and patients only access their own record.",
  },
  {
    title: "Timestamped Care History",
    text: "Every care status update records the previous state, new state, clinician note, and author.",
  },
  {
    title: "Reviewed Patient Education",
    text: "Doctors draft and submit articles while administrators review and approve every published piece.",
  },
];

export function HighlightsSection() {
  return (
    <section className="page-shell py-12 lg:py-20">
      <div className="overflow-hidden rounded-3xl bg-[#eef6f8] p-5 sm:rounded-[2rem] sm:p-10 lg:p-12">
        <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          <div className="min-w-0 space-y-6 sm:space-y-7">
            {highlights.map((item) => (
              <div key={item.title} className="border-b border-slate-200/80 pb-5 last:border-b-0 last:pb-0 sm:pb-6">
                <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>

          <div className="relative mx-auto w-full min-w-0 max-w-[420px]">
            <div className="overflow-hidden rounded-3xl bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=900&q=85"
                alt="Clinician smiling"
                className="h-[260px] w-full object-cover object-top sm:h-[340px]"
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 rounded-2xl bg-white p-3.5 shadow-sm sm:p-4">
              <div>
                <p className="text-2xl font-semibold text-slate-900">30+</p>
                <p className="text-xs text-slate-500">Active patient records</p>
              </div>
              <div className="border-l border-slate-100 pl-4">
                <p className="text-2xl font-semibold text-slate-900">100%</p>
                <p className="text-xs text-slate-500">Server-checked access</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
