'use client';

import { useEffect, useState } from 'react';
import { Users, Briefcase, AlertTriangle, DollarSign } from 'lucide-react';
import { getProfiles } from '@/features/profiles/services/profile-service';
import { getJobs } from '@/features/jobs/services/job-service';
import { getAllPayments } from '@/features/payments/services/payment-service';

export default function AdminDashboard() {
  const [totalUsers, setTotalUsers] = useState<number | null>(null);
  const [totalJobs, setTotalJobs] = useState<number | null>(null);
  const [openDisputes, setOpenDisputes] = useState<number | null>(null);
  const [revenue, setRevenue] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([getProfiles(), getJobs(), getAllPayments()]).then(
      ([profilesRes, jobsRes, paymentsRes]) => {
        if (cancelled) return;

        const profiles = Array.isArray(profilesRes.data) ? profilesRes.data : [];
        const jobs = Array.isArray(jobsRes.data) ? jobsRes.data : [];
        const payments = Array.isArray(paymentsRes.data) ? paymentsRes.data : [];

        setTotalUsers(profiles.length);
        setTotalJobs(jobs.length);
        setOpenDisputes(jobs.filter((j) => j.status === 'disputed').length);

        const totalRevenue = payments
          .filter((p) => p.status === 'completed')
          .reduce((sum, p) => sum + Number(p.platform_fee ?? 0), 0);
        setRevenue(totalRevenue);
      }
    );

    return () => {
      cancelled = true;
    };
  }, []);

  const adminStats = [
    {
      label: 'Total Users',
      value: totalUsers === null ? '—' : totalUsers.toLocaleString(),
      icon: Users,
      color: 'var(--color-primary)',
    },
    {
      label: 'Total Jobs',
      value: totalJobs === null ? '—' : totalJobs.toLocaleString(),
      icon: Briefcase,
      color: '#F59E0B',
    },
    {
      label: 'Open Disputes',
      value: openDisputes === null ? '—' : openDisputes.toLocaleString(),
      icon: AlertTriangle,
      color: '#EF4444',
    },
    {
      label: 'Revenue',
      value: revenue === null ? '—' : `₦${revenue.toLocaleString()}`,
      icon: DollarSign,
      color: 'var(--color-accent)',
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-outfit)' }}>Admin Dashboard</h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {adminStats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-md p-5"
            style={{ background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--color-border-light)' }}
          >
            <div className="h-10 w-10 rounded-md flex items-center justify-center mb-3" style={{ background: `${stat.color}15` }}>
              <stat.icon className="h-5 w-5" style={{ color: stat.color }} />
            </div>
            <p className="text-2xl font-bold" style={{ fontFamily: 'var(--font-outfit)' }}>{stat.value}</p>
            <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
