import React from 'react';
import {
  ShieldCheck,
  ShieldPlus,
  Clock,
  AlertTriangle,
  ShieldX,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { OutletInfo, OutletId, VerificationStatus } from '../data/dashboardData';

interface VerificationCardProps {
  selectedOutlet: OutletId;
  outlets: OutletInfo[];
  onViewDetails: () => void;
}

const STATUS_CONFIG: Record<
  VerificationStatus,
  {
    badgeText: string;
    badgeClasses: string;
    iconBg: string;
    iconColor: string;
    buttonLabel: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  verified: {
    badgeText: 'Verified',
    badgeClasses: 'bg-[#15965B]/90 backdrop-blur-sm text-white',
    iconBg: 'bg-white/65 border border-white/80',
    iconColor: 'text-[#681D1C]',
    buttonLabel: 'View Details',
    Icon: ShieldCheck,
  },
  pending: {
    badgeText: 'Pending Verification',
    badgeClasses: 'bg-[#F59E0B]/90 backdrop-blur-sm text-white',
    iconBg: 'bg-[#FEF3C7]/75 border border-white/80',
    iconColor: 'text-[#B45309]',
    buttonLabel: 'Check Status',
    Icon: Clock,
  },
  required: {
    badgeText: 'Verification Required',
    badgeClasses: 'bg-[#F59E0B]/90 backdrop-blur-sm text-white',
    iconBg: 'bg-[#FEF3C7]/75 border border-white/80',
    iconColor: 'text-[#B45309]',
    buttonLabel: 'Complete Verification',
    Icon: AlertTriangle,
  },
  rejected: {
    badgeText: 'Rejected',
    badgeClasses: 'bg-[#DC4545]/90 backdrop-blur-sm text-white',
    iconBg: 'bg-[#FEE2E2]/75 border border-white/80',
    iconColor: 'text-[#DC4545]',
    buttonLabel: 'Fix & Resubmit',
    Icon: ShieldX,
  },
};

export const VerificationCard: React.FC<VerificationCardProps> = ({
  selectedOutlet,
  outlets,
  onViewDetails,
}) => {
  const activeOutlet =
    selectedOutlet === 'all'
      ? null
      : outlets.find((o) => o.id === selectedOutlet) ?? outlets[0];

  const verifiedCount = outlets.filter((o) => o.verificationStatus === 'verified').length;
  const newVerificationCount = outlets.filter(
    (o) => o.verificationStatus !== 'verified'
  ).length;

  let status: VerificationStatus = 'verified';
  let description = 'Your outlet is verified and active.';

  if (activeOutlet) {
    status = activeOutlet.verificationStatus;
    description = activeOutlet.verificationNote;
  } else {
    const hasRejected = outlets.some((o) => o.verificationStatus === 'rejected');
    const hasRequired = outlets.some((o) => o.verificationStatus === 'required');
    const hasPending = outlets.some((o) => o.verificationStatus === 'pending');

    if (verifiedCount === outlets.length) {
      status = 'verified';
      description = `All ${outlets.length} outlets are verified and active.`;
    } else if (hasRejected) {
      status = 'rejected';
      description = `${verifiedCount} of ${outlets.length} outlets verified. One or more outlets require document resubmission.`;
    } else if (hasRequired || hasPending) {
      status = verifiedCount >= 2 ? 'verified' : 'required';
      description = `${verifiedCount} of ${outlets.length} outlets verified and active — ${
        outlets.length - verifiedCount
      } outlets have new verification requests.`;
    }
  }

  const config = STATUS_CONFIG[status];
  const StatusIcon = config.Icon;

  return (
    <section
      aria-label="Outlet Verification Status"
      role="button"
      tabIndex={0}
      onClick={onViewDetails}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onViewDetails();
        }
      }}
      className="jevan-glass-warm relative flex min-h-[124px] items-center overflow-hidden rounded-[14px] px-5 py-6 sm:px-7 sm:py-7 cursor-pointer transition-all hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#681D1C]/40"
    >
      {/* Subtle decorative shield graphic on the right */}
      <div
        className="pointer-events-none absolute -right-4 top-1/2 -translate-y-1/2 opacity-[0.09]"
        aria-hidden="true"
      >
        <ShieldCheck className="h-44 w-44 text-[#681D1C]" strokeWidth={1.3} />
      </div>

      <div className="relative z-10 flex w-full flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start sm:items-center gap-4">
          <div
            className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl backdrop-blur-md shadow-xs ${config.iconBg} ${config.iconColor}`}
          >
            <StatusIcon className="h-6.5 w-6.5" />
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base sm:text-[18px] font-bold text-[#2B1B18]">
                Verification
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide shadow-xs ${config.badgeClasses}`}
              >
                {status === 'verified' && <CheckCircle2 className="h-3 w-3" />}
                {config.badgeText}
              </span>
              <span className="jevan-glass-subtle inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-[#681D1C]">
                <ShieldPlus className="h-3 w-3 text-[#D94B38]" />
                New Verification{newVerificationCount > 0 ? ` (${newVerificationCount})` : ''}
              </span>
              {activeOutlet ? (
                <span className="text-xs font-semibold text-[#681D1C]">
                  • {activeOutlet.name}
                </span>
              ) : (
                <span className="text-xs font-semibold text-[#681D1C]">
                  • {verifiedCount}/{outlets.length} Outlets Verified
                </span>
              )}
            </div>
            <p className="text-[13px] sm:text-sm text-[#521413]/90">
              {description}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails();
            }}
            className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs sm:text-[13px] font-semibold text-[#681D1C] cursor-pointer"
          >
            <ShieldPlus className="h-4 w-4 text-[#D94B38]" />
            <span>New Verification</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails();
            }}
            className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4.5 py-2.5 text-xs sm:text-[13px] font-semibold cursor-pointer"
          >
            <span>{config.buttonLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
