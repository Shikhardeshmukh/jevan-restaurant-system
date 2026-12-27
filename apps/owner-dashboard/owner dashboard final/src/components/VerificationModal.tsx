import React from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldX,
  Upload,
} from 'lucide-react';
import { OutletId, OutletInfo, VerificationStatus } from '../data/dashboardData';

interface VerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedOutlet: OutletId;
  outlets: OutletInfo[];
  onUpdateOutletStatus: (
    outletId: Exclude<OutletId, 'all'>,
    status: VerificationStatus
  ) => void;
}

const BADGE_MAP: Record<
  VerificationStatus,
  { label: string; classes: string; icon: React.ComponentType<{ className?: string }> }
> = {
  verified: {
    label: 'Verified',
    classes: 'bg-[#E6F6EE] text-[#15965B]',
    icon: ShieldCheck,
  },
  pending: {
    label: 'Pending Verification',
    classes: 'bg-[#FEF3C7] text-[#B45309]',
    icon: Clock,
  },
  required: {
    label: 'Verification Required',
    classes: 'bg-[#FEF3C7] text-[#B45309]',
    icon: AlertCircle,
  },
  rejected: {
    label: 'Rejected',
    classes: 'bg-[#FEE2E2] text-[#DC4545]',
    icon: ShieldX,
  },
};

export const VerificationModal: React.FC<VerificationModalProps> = ({
  isOpen,
  onClose,
  selectedOutlet,
  outlets,
  onUpdateOutletStatus,
}) => {
  if (!isOpen) return null;

  const visibleOutlets =
    selectedOutlet === 'all'
      ? outlets
      : outlets.filter((o) => o.id === selectedOutlet);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B1B18]/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Outlet Verification Details"
    >
      <div className="jevan-glass-popover w-full max-w-3xl max-h-[90vh] overflow-hidden rounded-2xl flex flex-col">
        <div className="flex items-center justify-between border-b border-white/60 bg-[#F7EAE0]/55 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="jevan-btn-primary flex h-10 w-10 items-center justify-center rounded-xl">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#2B1B18]">
                Outlet Verification & Compliance
              </h2>
              <p className="text-xs text-[#756560]">
                FSSAI, GSTIN, Bank Settlement & POS Aggregator status
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="jevan-btn-glass inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#756560] hover:text-[#2B1B18] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="jevan-scroll flex-1 overflow-y-auto p-6 space-y-4">
          {visibleOutlets.map((outlet) => {
            const badge = BADGE_MAP[outlet.verificationStatus];
            const BadgeIcon = badge.icon;

            return (
              <div
                key={outlet.id}
                className="jevan-glass-subtle rounded-2xl p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#681D1C]/10">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-display text-base font-bold text-[#2B1B18]">
                        {outlet.name}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                      >
                        <BadgeIcon className="h-3.5 w-3.5" />
                        {badge.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#756560]">
                      {outlet.address} • GSTIN: {outlet.gstin} • FSSAI: {outlet.fssai}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Verification state for ${outlet.name}`}
                      value={outlet.verificationStatus}
                      onChange={(e) =>
                        onUpdateOutletStatus(
                          outlet.id,
                          e.target.value as VerificationStatus
                        )
                      }
                      className="jevan-btn-glass rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#2B1B18] focus:outline-none cursor-pointer"
                    >
                      <option value="verified">Verified</option>
                      <option value="pending">Pending Verification</option>
                      <option value="required">Verification Required</option>
                      <option value="rejected">Rejected</option>
                    </select>

                    {outlet.verificationStatus !== 'verified' && (
                      <button
                        type="button"
                        onClick={() => onUpdateOutletStatus(outlet.id, 'pending')}
                        className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Submit Docs
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-xs font-medium text-[#521413]">
                  {outlet.verificationNote}{' '}
                  <span className="text-[#A39690]">({outlet.verificationUpdatedAt})</span>
                </p>

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {outlet.checks.map((chk) => (
                    <div
                      key={chk.label}
                      className="flex items-start gap-2.5 rounded-xl bg-white/70 backdrop-blur-sm px-3 py-2.5 border border-white/80"
                    >
                      {chk.passed ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15965B]" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                      )}
                      <div>
                        <p className="text-xs font-semibold text-[#2B1B18]">
                          {chk.label}
                        </p>
                        <p className="text-[11px] text-[#756560]">{chk.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-white/60 bg-white/45 px-6 py-3.5">
          <p className="text-xs text-[#756560]">
            Use the status selector on any outlet to preview verification workflows.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
