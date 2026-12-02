'use client';

import { useEffect, useState } from 'react';
import { Briefcase, Search, Clock, CheckCircle } from 'lucide-react';
import { getJobs } from '@/features/jobs/services/job-service';
import type { JobRequest } from '@/features/jobs/types';

const filterStatusMap: Record<string, JobRequest['status'] | undefined> = {
  All: undefined,
  Open: 'open',
  'In Progress': 'in_progress',
  Completed: 'completed',
  Disputed: 'disputed',
};

function formatBudget(min: number | null, max: number | null): string {
  if (min != null && max != null) {
    return `₦${Number(min).toLocaleString()} – ₦${Number(max).toLocaleString()}`;
  }
  if (min != null || max != null) {
    return `₦${Number(min ?? max).toLocaleString()}`;
  }
  return '—';
}

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<JobRequest[]>([]);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getJobs({
      status: filterStatusMap[activeFilter],
      search: search.trim() || undefined,
    })
      .then(({ data, error: fetchError }) => {
        if (cancelled) return;
        if (fetchError) {
          setError(fetchError.message);
          setJobs([]);
          return;
        }
        if (Array.isArray(data)) {
          setJobs(data);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeFilter, search]);

  const activeNowCount = jobs.filter((j) =>
    ['open', 'bidding', 'assigned', 'in_progress'].includes(j.status)
  ).length;
  const completedCount = jobs.filter((j) => j.status === 'completed').length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-outfit)' }}>Jobs</h1>
        <p style={{ color: 'var(--color-text-secondary)' }}>Monitor all job requests across the platform</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5" style={{ color: 'var(--color-text-tertiary)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search jobs..."
            className="w-full rounded-md pl-11 pr-4 py-3 text-sm outline-none"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
          />
        </div>
        <div className="flex gap-2">
          {['All', 'Open', 'In Progress', 'Completed', 'Disputed'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setActiveFilter(f)}
              className="rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap transition-all"
              style={{
                background: activeFilter === f ? 'var(--color-primary-50)' : 'var(--color-surface)',
                border: `1px solid ${activeFilter === f ? 'var(--color-primary)' : 'var(--color-border)'}`,
                color: activeFilter === f ? 'var(--color-primary)' : 'var(--color-text-secondary)',
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Jobs', value: String(jobs.length), icon: Briefcase, color: 'var(--color-primary)' },
          { label: 'Active Now', value: String(activeNowCount), icon: Clock, color: '#F59E0B' },
          { label: 'Completed', value: String(completedCount), icon: CheckCircle, color: 'var(--color-accent)' },
        ].map((stat) => (
          <div key={stat.label} className="rounded-md p-4" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border-light)' }}>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-md flex items-center justify-center" style={{ background: `${stat.color}15` }}>
                <stat.icon className="h-5 w-5" style={{ color: stat.color }} />
              </div>
              <div>
                <p className="text-xl font-bold" style={{ fontFamily: 'var(--font-outfit)' }}>{stat.value}</p>
                <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{stat.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div
        className="rounded-md overflow-hidden"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border-light)' }}
      >
        <table className="w-full">
          <thead>
            <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
              {['Title', 'Customer', 'Category', 'Status', 'Budget', 'Created'].map((h) => (
                <th key={h} className="text-left px-6 py-3 text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                  Loading jobs...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-sm text-red-500">
                  {error}
                </td>
              </tr>
            ) : jobs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                  No jobs found
                </td>
              </tr>
            ) : (
              jobs.map((job) => (
                <tr key={job.id} style={{ borderBottom: '1px solid var(--color-border-light)' }}>
                  <td className="px-6 py-4 text-sm font-medium">{job.title}</td>
                  <td className="px-6 py-4 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    {job.profiles?.full_name ?? job.customer_name ?? '—'}
                  </td>
                  <td className="px-6 py-4 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    {job.categories?.name ?? job.category_name ?? '—'}
                  </td>
                  <td className="px-6 py-4 text-sm capitalize">
                    {job.status.replace(/_/g, ' ')}
                  </td>
                  <td className="px-6 py-4 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    {formatBudget(job.budget_min, job.budget_max)}
                  </td>
                  <td className="px-6 py-4 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    {new Date(job.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
