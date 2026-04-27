import Link from 'next/link';
import { ShieldOff } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-[#FAFAF8] flex items-center justify-center p-4">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
          <ShieldOff size={28} className="text-[#E74C3C]" />
        </div>
        <h1 className="text-2xl font-bold text-[#0C0C0A] mb-2">Access Denied</h1>
        <p className="text-sm text-[rgba(12,12,10,0.55)] mb-6">You don't have permission to access this area.</p>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 bg-[#F5A623] text-black font-semibold px-6 py-2.5 rounded-lg hover:opacity-90 transition-opacity text-sm"
        >
          Return to Login
        </Link>
      </div>
    </div>
  );
}
