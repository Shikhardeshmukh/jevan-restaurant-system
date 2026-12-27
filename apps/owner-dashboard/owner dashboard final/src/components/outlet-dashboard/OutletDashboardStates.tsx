import React from 'react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export const OutletDashboardSkeleton: React.FC = () => {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading outlet dashboard">
      {/* Row 1: Six KPI cards skeleton */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="h-4 w-36 rounded bg-[#E6D8CA]" />
          <div className="flex items-center gap-2">
            <div className="h-8 w-28 rounded-xl bg-[#E6D8CA]" />
            <div className="h-8 w-20 rounded-xl bg-[#EFE4D8]" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="jevan-card p-4 space-y-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-[#E6D8CA]" />
                <div className="h-3 w-20 rounded bg-[#EFE4D8]" />
              </div>
              <div className="h-6 w-24 rounded-md bg-[#E6D8CA]" />
              <div className="h-3 w-28 rounded bg-[#EFE4D8]" />
            </div>
          ))}
        </div>
      </div>

      {/* Row 3: Live order overview skeleton */}
      <div className="jevan-card p-4 sm:p-5 space-y-3">
        <div className="h-4 w-44 rounded bg-[#E6D8CA]" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-20 rounded-xl bg-[#F3EAE0]" />
          ))}
        </div>
      </div>

      {/* Row 4 & 5: Two-column skeletons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="jevan-card h-64 p-5" />
        <div className="jevan-card h-64 p-5" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="jevan-card h-72 p-5" />
        <div className="jevan-card h-72 p-5" />
      </div>
    </div>
  );
};

interface OutletDashboardErrorStateProps {
  message: string;
  onRetry: () => void;
}

export const OutletDashboardErrorState: React.FC<OutletDashboardErrorStateProps> = ({
  message,
  onRetry,
}) => {
  return (
    <div className="jevan-card p-8 text-center space-y-3" role="alert">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEE2E2] text-[#DC4545]">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <div className="space-y-1">
        <h2 className="font-display text-base font-bold text-[#1F1210]">
          Unable to load outlet dashboard
        </h2>
        <p className="mx-auto max-w-md text-xs text-[#5A4B46]">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="jevan-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Retry
      </button>
    </div>
  );
};

interface SectionEmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const SectionEmptyState: React.FC<SectionEmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="jevan-glass-subtle flex flex-col items-center justify-center rounded-2xl px-4 py-7 text-center">
      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#7F6F69] border border-[#681D1C]/10">
        <Inbox className="h-4 w-4" />
      </div>
      <p className="text-xs font-bold text-[#1F1210]">{title}</p>
      <p className="mt-0.5 max-w-xs text-[11px] text-[#7F6F69]">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="jevan-btn-glass mt-3 rounded-xl px-3 py-1.5 text-[11px] font-semibold text-[#681D1C] cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
