'use client';
import { DashboardBuilder } from '@/components/DashboardBuilder';

export default function DashboardPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <DashboardBuilder />
    </div>
  );
}
