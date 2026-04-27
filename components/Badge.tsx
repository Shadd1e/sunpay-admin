interface Props {
  label: string;
  variant?: 'gold' | 'green' | 'red' | 'blue' | 'purple' | 'teal' | 'orange' | 'pink' | 'gray';
}

const variants: Record<string, string> = {
  gold:   'bg-[#F5A623]/15 text-[#b87c0f]',
  green:  'bg-[#27AE60]/15 text-[#1a7a43]',
  red:    'bg-[#E74C3C]/15 text-[#b03a2e]',
  blue:   'bg-blue-100 text-blue-700',
  purple: 'bg-purple-100 text-purple-700',
  teal:   'bg-teal-100 text-teal-700',
  orange: 'bg-orange-100 text-orange-700',
  pink:   'bg-pink-100 text-pink-700',
  gray:   'bg-gray-100 text-gray-600',
};

export default function Badge({ label, variant = 'gray' }: Props) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${variants[variant] ?? variants.gray}`}>
      {label}
    </span>
  );
}

export function txTypeBadge(type: string) {
  const map: Record<string, { label: string; variant: Props['variant'] }> = {
    topup:          { label: 'Top Up',        variant: 'green'  },
    transfer_out:   { label: 'Transfer Out',  variant: 'blue'   },
    transfer_in:    { label: 'Transfer In',   variant: 'blue'   },
    nfc_tap:        { label: 'NFC Tap',       variant: 'gold'   },
    airtime:        { label: 'Airtime',       variant: 'purple' },
    electricity:    { label: 'Electricity',   variant: 'purple' },
    cable_tv:       { label: 'Cable TV',      variant: 'purple' },
    data:           { label: 'Data',          variant: 'purple' },
    crypto_topup:   { label: 'Crypto',        variant: 'orange' },
    admin_credit:   { label: 'Admin Credit',  variant: 'teal'   },
    referral_bonus: { label: 'Referral',      variant: 'pink'   },
    withdrawal:     { label: 'Withdrawal',    variant: 'red'    },
    bill:           { label: 'Bill',          variant: 'purple' },
  };
  const cfg = map[type] ?? { label: type, variant: 'gray' as Props['variant'] };
  return <Badge label={cfg.label} variant={cfg.variant} />;
}
