'use client';
import { DashboardBuilder } from '@/components/DashboardBuilder';

export default function DashboardDetailPage({ params }: { params: { id: string } }) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <DashboardBuilder dashboardId={params.id} />
    </div>
  );
}
