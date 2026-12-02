'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import { getJobs, updateJob } from '@/features/jobs/services/job-service';
import type { JobRequest } from '@/features/jobs/types';

type DisputeTab = 'Open' | 'Under Review' | 'Resolved';

const tabStatusMap: Record<DisputeTab, JobRequest['status'] | null> = {
  Open: 'disputed',
  'Under Review': null,
  Resolved: 'resolved',
};

const emptyCopyMap: Record<DisputeTab, { title: string; subtitle: string }> = {
  Open: {
    title: 'No open disputes',
    subtitle: 'All clear! There are no unresolved disputes at this time.',
  },
  'Under Review': {
    title: 'No disputes under review',
    subtitle: 'There are currently no disputes flagged for review.',
  },
  Resolved: {
    title: 'No resolved disputes',
    subtitle: 'Resolved disputes will appear here once closed.',
  },
};

export default function AdminDisputesPage() {
  const [activeTab, setActiveTab] = useState<DisputeTab>('Open');
  const [disputes, setDisputes] = useState<JobRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const status = tabStatusMap[activeTab];

    if (!status) {
      setDisputes([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    getJobs({ status })
      .then(({ data, error: fetchError }) => {
        if (cancelled) return;
        if (fetchError) {
          setError(fetchError.message);
          setDisputes([]);
          return;
        }
        setDisputes(Array.isArray(data) ? data : []);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  const handleResolve = async (jobId: string) => {
    setResolvingId(jobId);
    const { error: updateError } = await updateJob(jobId, { status: 'resolved' });
    setResolvingId(null);
    if (!updateError) {
      setDisputes((prev) => prev.filter((d) => d.id !== jobId));
    }
  };

  const emptyCopy = emptyCopyMap[activeTab];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-outfit)' }}>Disputes</h1>
        <p style={{ color: 'var(--color-text-secondary)' }}>Review and resolve reported issues</p>
      </div>

      <div className="flex gap-1 rounded-md p-1" style={{ background: 'var(--color-bg-secondary)' }}>
        {(['Open', 'Under Review', 'Resolved'] as DisputeTab[]).map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className="flex-1 rounded-md px-4 py-2 text-sm font-medium transition-all"
              style={{
                background: isActive ? 'var(--color-surface)' : 'transparent',
                color: isActive ? 'var(--color-text)' : 'var(--color-text-secondary)',
                boxShadow: isActive ? 'var(--shadow-sm)' : 'none',
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div
          className="rounded-md p-12 text-center text-sm"
          style={{ background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--color-border-light)', color: 'var(--color-text-secondary)' }}
        >
          Loading disputes...
        </div>
      ) : error ? (
        <div
          className="rounded-md p-12 text-center text-sm text-red-500"
          style={{ background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--color-border-light)' }}
        >
          {error}
        </div>
      ) : disputes.length === 0 ? (
        <div
          className="rounded-md p-12 text-center"
          style={{ background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--color-border-light)' }}
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ background: 'rgba(16,185,129,0.1)' }}>
            <AlertTriangle className="h-8 w-8" style={{ color: 'var(--color-accent)' }} />
          </div>
          <h3 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-outfit)' }}>{emptyCopy.title}</h3>
          <p style={{ color: 'var(--color-text-secondary)' }}>{emptyCopy.subtitle}</p>
        </div>
      ) : (
        <div
          className="rounded-md overflow-hidden"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border-light)' }}
        >
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {['Job Title', 'Customer', 'Category', 'Status', 'Created', ...(activeTab === 'Open' ? ['Action'] : [])].map((h) => (
                  <th key={h} className="text-left px-6 py-3 text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {disputes.map((job) => (
                <tr key={job.id} style={{ borderBottom: '1px solid var(--color-border-light)' }}>
                  <td className="px-6 py-4 text-sm font-medium">{job.title}</td>
                  <td className="px-6 py-4 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    {job.profiles?.full_name ?? job.customer_name ?? '—'}
                  </td>
                  <td className="px-6 py-4 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    {job.categories?.name ?? job.category_name ?? '—'}
                  </td>
                  <td className="px-6 py-4 text-sm capitalize">{job.status.replace(/_/g, ' ')}</td>
                  <td className="px-6 py-4 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    {new Date(job.created_at).toLocaleDateString()}
                  </td>
                  {activeTab === 'Open' && (
                    <td className="px-6 py-4 text-sm">
                      <button
                        type="button"
                        disabled={resolvingId === job.id}
                        onClick={() => handleResolve(job.id)}
                        className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50"
                        style={{ background: 'var(--color-primary-50)', color: 'var(--color-primary)' }}
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        {resolvingId === job.id ? 'Resolving...' : 'Mark Resolved'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
