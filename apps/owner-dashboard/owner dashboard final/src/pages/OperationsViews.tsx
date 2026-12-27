import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  User,
} from 'lucide-react';
import { OUTLETS, OutletId } from '../data/dashboardData';
import { NavRoute } from '../components/Sidebar';

interface SecondaryModuleViewProps {
  route: 'profile' | 'account-settings';
  selectedOutlet: OutletId;
  onNavigate: (route: NavRoute) => void;
}

export const SecondaryModuleView: React.FC<SecondaryModuleViewProps> = ({
  route,
  selectedOutlet,
  onNavigate,
}) => {
  void selectedOutlet;
  void OUTLETS;

  const moduleMeta: Record<
    SecondaryModuleViewProps['route'],
    { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }
  > = {
    profile: {
      title: 'Owner Profile',
      subtitle: 'Account identity, restaurant group ownership & security preferences',
      icon: User,
    },
    'account-settings': {
      title: 'Account Settings',
      subtitle: 'Notification preferences, GST defaults & billing configuration',
      icon: ShieldCheck,
    },
  };

  const meta = moduleMeta[route];
  const Icon = meta.icon;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="jevan-btn-glass inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#1F1210] hover:text-[#681D1C] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Icon className="h-5 w-5 text-[#681D1C]" />
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1F1210]">
                {meta.title}
              </h1>
            </div>
            <p className="text-sm text-[#5A4B46]">{meta.subtitle}</p>
          </div>
        </div>
      </div>

      <div className="jevan-card p-6 max-w-2xl space-y-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#681D1C] text-lg font-bold text-white">
            RS
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#1F1210]">
              Riya Sharma
            </h2>
            <p className="text-sm text-[#5A4B46]">
              Owner • जेवणू (Jevan) Family Restaurant Group (4 Outlets)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#681D1C]/12">
          <div className="jevan-glass-subtle rounded-xl p-3.5">
            <p className="text-xs text-[#5A4B46]">Registered Email</p>
            <p className="mt-0.5 text-sm font-semibold text-[#1F1210]">
              riya@jevanpos.in
            </p>
          </div>
          <div className="jevan-glass-subtle rounded-xl p-3.5">
            <p className="text-xs text-[#5A4B46]">Primary Mobile</p>
            <p className="mt-0.5 text-sm font-semibold text-[#1F1210]">
              +91 98260 44100
            </p>
          </div>
          <div className="jevan-glass-subtle rounded-xl p-3.5">
            <p className="text-xs text-[#5A4B46]">Default Currency &amp; Tax</p>
            <p className="mt-0.5 text-sm font-semibold text-[#1F1210]">
              INR (₹) • GST 5% Restaurant Slab
            </p>
          </div>
          <div className="jevan-glass-subtle rounded-xl p-3.5">
            <p className="text-xs text-[#5A4B46]">Two-Factor Authentication</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-semibold text-[#15965B]">
              <CheckCircle2 className="h-4 w-4" /> Enabled via OTP
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
