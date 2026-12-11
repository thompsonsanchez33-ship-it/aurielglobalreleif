import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageSquareText,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { COUNTRY_MISSIONS } from '../data/ngoData';
import type { CryptoWallet, DonationRecord, DonorReviewRecord, PayPalConfig } from '../types/appTypes';
import { BrandLogo3D } from './BrandLogo3D';

interface AdminConsoleProps {
  onExitAdmin: () => void;
  onDataUpdated: () => Promise<void>;
}

type AdminSection = 'overview' | 'paypal' | 'crypto' | 'reviews' | 'security';

interface DashboardStats {
  totalRaisedUsd: number;
  paypalTotalUsd: number;
  cryptoTotalUsd: number;
  totalDonations: number;
  publishedReviews: number;
  totalReviews: number;
  activeWallets: number;
}

// Neutralize CSV formula injection (=, +, -, @, tab, CR)
function safeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const AdminConsole: React.FC<AdminConsoleProps> = ({ onExitAdmin, onDataUpdated }) => {
  // Bearer token kept strictly in React memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AdminSection>('overview');

  // Login form
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  // Dashboard state
  const [loadingDash, setLoadingDash] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [reviews, setReviews] = useState<DonorReviewRecord[]>([]);
  const [paypalForm, setPaypalForm] = useState<PayPalConfig>({
    paypalTag: '',
    paypalEmail: '',
    merchantName: '',
    currency: 'USD',
    enabled: true,
    updatedAt: '',
  });
  const [walletsForm, setWalletsForm] = useState<CryptoWallet[]>([]);

  // Feedback banner
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Filters: Donations
  const [donSearch, setDonSearch] = useState('');
  const [donMethodFilter, setDonMethodFilter] = useState<'All' | 'PayPal' | 'Crypto'>('All');

  // Filters & Composer: Reviews
  const [revSearch, setRevSearch] = useState('');
  const [revMethodFilter, setRevMethodFilter] = useState<'All' | 'PayPal' | 'Crypto'>('All');
  const [revStatusFilter, setRevStatusFilter] = useState<'All' | 'published' | 'hidden'>('All');
  const [showNewReviewForm, setShowNewReviewForm] = useState(false);
  const [newRevName, setNewRevName] = useState('');
  const [newRevRole, setNewRevRole] = useState('');
  const [newRevOrg, setNewRevOrg] = useState('');
  const [newRevMethod, setNewRevMethod] = useState<'PayPal' | 'Crypto'>('PayPal');
  const [newRevAmount, setNewRevAmount] = useState(1500);
  const [newRevRegion, setNewRevRegion] = useState('Sudan · Financial Relief');
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevQuote, setNewRevQuote] = useState('');

  // Add Crypto Wallet form
  const [showAddWallet, setShowAddWallet] = useState(false);
  const [addSymbol, setAddSymbol] = useState('');
  const [addName, setAddName] = useState('');
  const [addNetwork, setAddNetwork] = useState('');
  const [addAddress, setAddAddress] = useState('');
  const [addPrice, setAddPrice] = useState('1');
  const [addConfTime, setAddConfTime] = useState('~15 seconds');
  const [addNote, setAddNote] = useState('');

  // Security password rotation
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [confirmAdminPassword, setConfirmAdminPassword] = useState('');

  const showToast = (type: 'ok' | 'err', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const headers = new Headers(options.headers);
      if (adminToken) {
        headers.set('Authorization', `Bearer ${adminToken}`);
      }
      if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, { ...options, headers });
      if (res.status === 401) {
        setAdminToken(null);
        throw new Error('Admin session expired. Please sign in again.');
      }
      return res;
    },
    [adminToken]
  );

  const loadDashboard = useCallback(async () => {
    if (!adminToken) return;
    setLoadingDash(true);
    try {
      const res = await authFetch('/api/admin/dashboard');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load dashboard');
      setStats(data.stats);
      setDonations(data.donations);
      setReviews(data.reviews);
      setPaypalForm(data.paypalConfig);
      setWalletsForm(data.cryptoWallets);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Unable to load admin data');
    } finally {
      setLoadingDash(false);
    }
  }, [adminToken, authFetch]);

  useEffect(() => {
    if (adminToken) {
      loadDashboard();
    }
  }, [adminToken, loadDashboard]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser.trim(), password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Invalid credentials.');
        return;
      }
      setAdminToken(data.token);
      setAdminUsername(data.username);
      setLoginPass('');
    } catch {
      setLoginError('Unable to reach authentication server.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authFetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // Ignore logout network error
    }
    setAdminToken(null);
    setAdminUsername('');
  };

  const handleSavePayPal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/admin/paypal', {
        method: 'PUT',
        body: JSON.stringify(paypalForm),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Failed to update PayPal settings');
        return;
      }
      setPaypalForm(data.paypalConfig);
      await onDataUpdated();
      showToast('ok', 'PayPal tag & receiving details updated across the donation portal.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error updating PayPal settings');
    }
  };

  const handleSaveWallets = async () => {
    try {
      const res = await authFetch('/api/admin/crypto', {
        method: 'PUT',
        body: JSON.stringify({ wallets: walletsForm }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Failed to save crypto wallet addresses');
        return;
      }
      setWalletsForm(data.cryptoWallets);
      await onDataUpdated();
      await loadDashboard();
      showToast('ok', 'All cryptocurrency wallet addresses saved and synced live.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error saving crypto wallets');
    }
  };

  const handleAddWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/admin/crypto', {
        method: 'POST',
        body: JSON.stringify({
          symbol: addSymbol,
          name: addName,
          network: addNetwork,
          address: addAddress,
          usdPrice: Number(addPrice),
          confirmationTime: addConfTime,
          note: addNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Failed to add wallet');
        return;
      }
      setWalletsForm(data.cryptoWallets);
      setShowAddWallet(false);
      setAddSymbol('');
      setAddName('');
      setAddNetwork('');
      setAddAddress('');
      setAddNote('');
      await onDataUpdated();
      await loadDashboard();
      showToast('ok', `Added ${data.wallet.symbol} receiving wallet.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error adding wallet');
    }
  };

  const handleDeleteWallet = async (id: string) => {
    try {
      const res = await authFetch(`/api/admin/crypto/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Unable to delete wallet');
        return;
      }
      setWalletsForm(data.cryptoWallets);
      await onDataUpdated();
      await loadDashboard();
      showToast('ok', 'Wallet removed.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error removing wallet');
    }
  };

  const handlePublishAdminReview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/admin/reviews', {
        method: 'POST',
        body: JSON.stringify({
          name: newRevName,
          role: newRevRole,
          organization: newRevOrg,
          paymentMethod: newRevMethod,
          amountUsd: newRevAmount,
          regionFunded: newRevRegion,
          rating: newRevRating,
          quote: newRevQuote,
          status: 'published',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Failed to publish donor review');
        return;
      }
      setReviews(data.reviews);
      setNewRevName('');
      setNewRevRole('');
      setNewRevOrg('');
      setNewRevQuote('');
      setShowNewReviewForm(false);
      await onDataUpdated();
      await loadDashboard();
      showToast('ok', 'Verified donor review published directly to the Patron Ledger.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error publishing review');
    }
  };

  const handleToggleReviewStatus = async (review: DonorReviewRecord) => {
    const nextStatus = review.status === 'published' ? 'hidden' : 'published';
    try {
      const res = await authFetch(`/api/admin/reviews/${encodeURIComponent(review.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Unable to update review status');
        return;
      }
      setReviews(data.reviews);
      await onDataUpdated();
      await loadDashboard();
      showToast('ok', `Review marked as ${nextStatus}.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error updating review');
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      const res = await authFetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Unable to delete review');
        return;
      }
      setReviews(data.reviews);
      await onDataUpdated();
      await loadDashboard();
      showToast('ok', 'Review deleted from patron ledger.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error deleting review');
    }
  };

  const handleMarkDonationSettled = async (don: DonationRecord) => {
    const nextStatus = don.status === 'Settled' ? 'Verified' : 'Settled';
    try {
      const res = await authFetch(`/api/admin/donations/${encodeURIComponent(don.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Unable to update donation status');
        return;
      }
      setDonations(data.donations);
      showToast('ok', `Donation ${don.certificateId} marked ${nextStatus}.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error updating donation');
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Certificate ID',
      'Date',
      'Donor Name',
      'Donor Email',
      'Amount USD',
      'Method',
      'Recipient Tag / Wallet',
      'Tx Reference',
      'Corridor',
      'Status',
    ];
    const rows = donations.map((d) => [
      d.certificateId,
      d.timestamp,
      d.donorName,
      d.donorEmail,
      d.amountUsd,
      d.paymentMethod,
      d.recipientTarget,
      d.txReference,
      d.missionTitle,
      d.status,
    ]);
    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => safeCsvCell(cell)).join(','))
      .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aurelia-global-relief-donations-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAdminPassword !== confirmAdminPassword) {
      showToast('err', 'Passwords do not match.');
      return;
    }
    try {
      const res = await authFetch('/api/admin/password', {
        method: 'POST',
        body: JSON.stringify({ newPassword: newAdminPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Failed to update password');
        return;
      }
      setNewAdminPassword('');
      setConfirmAdminPassword('');
      showToast('ok', 'Administrator password updated securely.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error updating password');
    }
  };

  // Filtered views
  const filteredDonations = donations.filter((d) => {
    if (donMethodFilter !== 'All' && d.paymentMethod !== donMethodFilter) return false;
    if (!donSearch.trim()) return true;
    const q = donSearch.toLowerCase();
    return (
      d.donorName.toLowerCase().includes(q) ||
      d.certificateId.toLowerCase().includes(q) ||
      d.missionTitle.toLowerCase().includes(q) ||
      d.recipientTarget.toLowerCase().includes(q)
    );
  });

  const filteredReviews = reviews.filter((r) => {
    if (revMethodFilter !== 'All' && r.paymentMethod !== revMethodFilter) return false;
    if (revStatusFilter !== 'All' && r.status !== revStatusFilter) return false;
    if (!revSearch.trim()) return true;
    const q = revSearch.toLowerCase();
    return (
      r.name.toLowerCase().includes(q) ||
      r.organization.toLowerCase().includes(q) ||
      r.regionFunded.toLowerCase().includes(q) ||
      r.quote.toLowerCase().includes(q)
    );
  });

  // ------------------------------------------------------------------
  // Unauthenticated Admin Login Screen
  // ------------------------------------------------------------------
  if (!adminToken) {
    return (
      <div className="min-h-screen bg-[#080A0D] text-[#F4F1EA] flex flex-col">
        <header className="h-[72px] border-b border-white/10 px-6 lg:px-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandLogo3D size="sm" />
            <span className="font-serif text-2xl font-semibold">Aurelia Global Relief</span>
          </div>
          <button
            type="button"
            onClick={onExitAdmin}
            className="px-4 py-2 bg-[#161C26] hover:bg-[#1F2735] border border-white/15 rounded-md text-xs font-medium flex items-center gap-2 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Public Site</span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <form
            onSubmit={handleLogin}
            className="w-full max-w-md card-3d-surface rounded-xl p-8 space-y-5"
          >
            <div>
              <div className="flex items-center gap-2 text-xs text-[#D4AF37] font-medium">
                <ShieldCheck className="w-4 h-4" />
                <span>Restricted Treasury &amp; Patron Console</span>
              </div>
              <h1 className="font-serif text-3xl font-semibold text-[#F4F1EA] mt-2">
                Administrator Sign In
              </h1>
              <p className="text-xs text-[#9CA3AF] mt-1.5 leading-relaxed">
                Manage PayPal receiving tags, multi-chain crypto treasury wallets, donation settlement records, and verified donor reviews.
              </p>
            </div>

            {loginError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-[#3B1818]/70 border border-[#EF4444]/40 text-xs text-[#FCA5A5]"
              >
                {loginError}
              </div>
            )}

            <div>
              <label htmlFor="admin-user" className="block text-xs text-[#9CA3AF] mb-1.5">
                Admin Username
              </label>
              <input
                id="admin-user"
                type="text"
                required
                autoComplete="username"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                placeholder="Enter administrator username"
                className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-4 py-2.5 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label htmlFor="admin-pass" className="block text-xs text-[#9CA3AF] mb-1.5">
                Admin Password
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                autoComplete="current-password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="Enter administrator password"
                className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-4 py-2.5 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full py-3 px-6 bg-[#D4AF37] hover:bg-[#E5C76B] disabled:opacity-60 text-[#080A0D] text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {loginBusy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Access Admin Console</span>
            </button>
          </form>
        </main>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Authenticated Admin Workspace (Sidebar + Top Header + Dense Grids)
  // ------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#080A0D] text-[#F4F1EA] flex flex-col lg:flex-row">
      {/* Sidebar Navigation (260px on Desktop) */}
      <aside className="w-full lg:w-[260px] bg-[#0B0E14] border-b lg:border-b-0 lg:border-r border-white/10 shrink-0 flex flex-col justify-between">
        <div>
          <div className="h-[72px] px-6 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo3D size="sm" />
              <span className="font-serif text-xl font-semibold text-[#F4F1EA] truncate">
                Aurelia Global
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#D4AF37] shrink-0">{adminUsername}</span>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {[
              { id: 'overview', label: 'Donations Ledger', icon: LayoutDashboard },
              { id: 'paypal', label: 'PayPal Tag & Details', icon: CreditCard },
              { id: 'crypto', label: 'Crypto Wallets', icon: Coins },
              { id: 'reviews', label: 'Patron Ledger Reviews', icon: MessageSquareText },
              { id: 'security', label: 'Admin Security', icon: KeyRound },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as AdminSection)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#171E2B] text-[#D4AF37] border border-[#D4AF37]/30'
                      : 'text-[#A9B1BD] hover:text-[#F4F1EA] hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-2 p-4 border-t border-white/10">
          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full py-2 px-3 bg-[#161C26] hover:bg-[#1F2735] border border-white/10 rounded-lg text-xs font-medium text-[#F4F1EA] flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Public Site</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 px-3 text-xs text-[#9CA3AF] hover:text-[#FCA5A5] flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on Left, Primary Actions on Right */}
        <header className="h-[72px] px-6 lg:px-8 border-b border-white/10 bg-[#080A0D] flex items-center justify-between gap-4">
          <div className="text-xs text-[#9CA3AF] flex items-center gap-2 truncate">
            <span>Aurelia Global Relief</span>
            <span>/</span>
            <span className="text-[#F4F1EA] font-medium capitalize">
              {activeTab === 'overview'
                ? 'Donations Ledger'
                : activeTab === 'paypal'
                  ? 'PayPal Receiving Details'
                  : activeTab === 'crypto'
                    ? 'Cryptocurrency Treasury Wallets'
                    : activeTab === 'reviews'
                      ? 'Patron Ledger Reviews'
                      : 'Administrator Security'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onExitAdmin}
              className="lg:hidden px-3 py-1.5 bg-[#161C26] border border-white/15 rounded text-xs font-medium whitespace-nowrap"
            >
              Public Site
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 bg-[#161C26] hover:bg-[#1F2735] border border-white/15 rounded-md text-xs font-medium text-[#F4F1EA] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Download CSV</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-8">
          {statusMessage && (
            <div
              role="status"
              className={`p-3.5 rounded-lg border text-xs flex items-center justify-between ${
                statusMessage.type === 'ok'
                  ? 'bg-[#12261E] border-[#16A34A]/40 text-[#86EFAC]'
                  : 'bg-[#3B1818] border-[#EF4444]/40 text-[#FCA5A5]'
              }`}
            >
              <span>{statusMessage.text}</span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="text-xs underline ml-4"
              >
                Dismiss
              </button>
            </div>
          )}

          {loadingDash && !stats ? (
            <div className="py-20 flex items-center justify-center text-sm text-[#9CA3AF] gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#D4AF37]" />
              <span>Loading treasury &amp; patron ledger...</span>
            </div>
          ) : null}

          {/* SECTION 1: OVERVIEW & DONATIONS LEDGER */}
          {activeTab === 'overview' && stats && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-xl bg-[#0F131A] border border-white/10">
                  <span className="text-xs text-[#9CA3AF]">Total Tracked Grants</span>
                  <p className="font-mono tabular-nums text-2xl font-semibold text-[#D4AF37] mt-1">
                    ${stats.totalRaisedUsd.toLocaleString()}
                  </p>
                  <span className="text-[11px] text-[#8892A0] mt-1 block">
                    {stats.totalDonations} recorded contributions
                  </span>
                </div>
                <div className="p-5 rounded-xl bg-[#0F131A] border border-white/10">
                  <span className="text-xs text-[#9CA3AF]">PayPal Rail Volume</span>
                  <p className="font-mono tabular-nums text-2xl font-semibold text-[#F4F1EA] mt-1">
                    ${stats.paypalTotalUsd.toLocaleString()}
                  </p>
                  <span className="text-[11px] text-[#93C5FD] mt-1 block truncate">
                    Tag: paypal.me/{paypalForm.paypalTag || 'unset'}
                  </span>
                </div>
                <div className="p-5 rounded-xl bg-[#0F131A] border border-white/10">
                  <span className="text-xs text-[#9CA3AF]">Crypto Treasury Volume</span>
                  <p className="font-mono tabular-nums text-2xl font-semibold text-[#F4F1EA] mt-1">
                    ${stats.cryptoTotalUsd.toLocaleString()}
                  </p>
                  <span className="text-[11px] text-[#8892A0] mt-1 block">
                    {stats.activeWallets} active wallet networks
                  </span>
                </div>
                <div className="p-5 rounded-xl bg-[#0F131A] border border-white/10">
                  <span className="text-xs text-[#9CA3AF]">Patron Ledger Reviews</span>
                  <p className="font-mono tabular-nums text-2xl font-semibold text-[#F4F1EA] mt-1">
                    {stats.publishedReviews} / {stats.totalReviews}
                  </p>
                  <span className="text-[11px] text-[#8892A0] mt-1 block">
                    Published on public site
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-[#0F131A] border border-white/10 overflow-hidden">
                <div className="p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h2 className="font-serif text-2xl font-semibold text-[#F4F1EA]">
                    Live Incoming Donations Ledger
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#8892A0] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={donSearch}
                        onChange={(e) => setDonSearch(e.target.value)}
                        placeholder="Search donor, ID, wallet..."
                        className="bg-[#080A0D] border border-white/15 rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                    <div className="flex items-center p-0.5 bg-[#080A0D] border border-white/10 rounded-lg">
                      {(['All', 'PayPal', 'Crypto'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDonMethodFilter(m)}
                          className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                            donMethodFilter === m
                              ? 'bg-[#D4AF37] text-[#080A0D]'
                              : 'text-[#9CA3AF] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-[#8892A0] bg-[#0B0E14]">
                        <th className="py-3 px-4 font-medium">Certificate</th>
                        <th className="py-3 px-4 font-medium">Donor</th>
                        <th className="py-3 px-4 font-medium">Corridor</th>
                        <th className="py-3 px-4 font-medium">Channel &amp; Recipient</th>
                        <th className="py-3 px-4 font-medium text-right">Amount</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                        <th className="py-3 px-4 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredDonations.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-[#8892A0]">
                            No donations match the current search filter.
                          </td>
                        </tr>
                      ) : (
                        filteredDonations.map((d) => (
                          <tr key={d.id} className="hover:bg-white/[0.02]">
                            <td className="py-3 px-4 font-mono tabular-nums text-[#D4AF37] whitespace-nowrap">
                              {d.certificateId}
                            </td>
                            <td className="py-3 px-4">
                              <span className="text-[#F4F1EA] font-medium block">{d.donorName}</span>
                              <span className="text-[#8892A0] text-[11px]">{d.donorEmail}</span>
                            </td>
                            <td className="py-3 px-4 text-[#C4C8D0]">{d.missionTitle}</td>
                            <td className="py-3 px-4 max-w-[260px]">
                              <span className="text-[#93C5FD] font-medium block">
                                {d.paymentMethod}
                              </span>
                              <span className="font-mono text-[11px] text-[#8892A0] truncate block">
                                {d.recipientTarget}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-right font-semibold text-[#F4F1EA] whitespace-nowrap">
                              ${d.amountUsd.toLocaleString()}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={
                                  d.status === 'Settled'
                                    ? 'text-[#4ADE80] font-medium'
                                    : 'text-[#D4AF37] font-medium'
                                }
                              >
                                {d.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleMarkDonationSettled(d)}
                                className="px-2.5 py-1 bg-[#161C26] hover:bg-[#202938] border border-white/10 rounded text-[11px] text-[#E5E7EB]"
                              >
                                {d.status === 'Settled' ? 'Mark Verified' : 'Mark Settled'}
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: PAYPAL TAG & RECEIVING DETAILS */}
          {activeTab === 'paypal' && (
            <form
              onSubmit={handleSavePayPal}
              className="max-w-2xl rounded-xl bg-[#0F131A] border border-white/10 p-6 lg:p-8 space-y-5"
            >
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#F4F1EA]">
                  PayPal Tag &amp; Merchant Configuration
                </h2>
                <p className="text-xs text-[#9CA3AF] mt-1 leading-relaxed">
                  All PayPal donations submitted on the public site automatically route to this PayPal.me tag and merchant email, generating live PayPal checkout links and audit records.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="adm-pp-tag" className="block text-xs text-[#9CA3AF] mb-1.5">
                    PayPal.me Tag / Handle
                  </label>
                  <input
                    id="adm-pp-tag"
                    type="text"
                    value={paypalForm.paypalTag}
                    onChange={(e) =>
                      setPaypalForm((p) => ({ ...p, paypalTag: e.target.value }))
                    }
                    placeholder="e.g. AureliaGlobalRelief"
                    className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-4 py-2.5 text-sm font-mono text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                  />
                  <span className="text-[11px] text-[#8892A0] mt-1 block">
                    Live checkout URL: https://www.paypal.me/{paypalForm.paypalTag || 'yourtag'}
                  </span>
                </div>

                <div>
                  <label htmlFor="adm-pp-email" className="block text-xs text-[#9CA3AF] mb-1.5">
                    PayPal Merchant Email
                  </label>
                  <input
                    id="adm-pp-email"
                    type="email"
                    value={paypalForm.paypalEmail}
                    onChange={(e) =>
                      setPaypalForm((p) => ({ ...p, paypalEmail: e.target.value }))
                    }
                    placeholder="treasury@aureliarelief.org"
                    className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-4 py-2.5 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="adm-pp-merchant" className="block text-xs text-[#9CA3AF] mb-1.5">
                    Merchant Display Name
                  </label>
                  <input
                    id="adm-pp-merchant"
                    type="text"
                    value={paypalForm.merchantName}
                    onChange={(e) =>
                      setPaypalForm((p) => ({ ...p, merchantName: e.target.value }))
                    }
                    className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-4 py-2.5 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label htmlFor="adm-pp-curr" className="block text-xs text-[#9CA3AF] mb-1.5">
                    Settlement Currency
                  </label>
                  <select
                    id="adm-pp-curr"
                    value={paypalForm.currency}
                    onChange={(e) =>
                      setPaypalForm((p) => ({
                        ...p,
                        currency: e.target.value as 'USD' | 'EUR' | 'GBP',
                      }))
                    }
                    className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-4 py-2.5 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-3 pt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={paypalForm.enabled}
                  onChange={(e) =>
                    setPaypalForm((p) => ({ ...p, enabled: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#D4AF37]"
                />
                <span className="text-xs text-[#E5E7EB]">
                  Enable PayPal checkout on public Donation Portal
                </span>
              </label>

              <div className="pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#D4AF37] hover:bg-[#E5C76B] text-[#080A0D] text-xs font-semibold rounded-lg transition-colors flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Save PayPal Receiving Details</span>
                </button>
              </div>
            </form>
          )}

          {/* SECTION 3: CRYPTOCURRENCY WALLET ADDRESSES */}
          {activeTab === 'crypto' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#F4F1EA]">
                    Cryptocurrency Receiving Wallets
                  </h2>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    Update BTC, ETH, USDT, USDC, SOL, or add new network addresses. Every change immediately updates the Donation Portal QR codes and settlement routing.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAddWallet((s) => !s)}
                    className="px-3.5 py-2 bg-[#161C26] hover:bg-[#1F2735] border border-white/15 rounded-lg text-xs font-medium text-[#F4F1EA] flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Add Crypto Wallet</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveWallets}
                    className="px-4 py-2 bg-[#D4AF37] hover:bg-[#E5C76B] text-[#080A0D] rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save All Wallets</span>
                  </button>
                </div>
              </div>

              {showAddWallet && (
                <form
                  onSubmit={handleAddWallet}
                  className="p-6 rounded-xl bg-[#0F131A] border border-[#D4AF37]/40 space-y-4"
                >
                  <h3 className="font-serif text-xl font-semibold text-[#F4F1EA]">
                    Add New Cryptocurrency Network
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      type="text"
                      required
                      value={addSymbol}
                      onChange={(e) => setAddSymbol(e.target.value)}
                      placeholder="Symbol (e.g. LTC, XRP, BNB)"
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs font-mono text-[#F4F1EA]"
                    />
                    <input
                      type="text"
                      required
                      value={addName}
                      onChange={(e) => setAddName(e.target.value)}
                      placeholder="Asset Name (e.g. Litecoin)"
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-[#F4F1EA]"
                    />
                    <input
                      type="text"
                      required
                      value={addNetwork}
                      onChange={(e) => setAddNetwork(e.target.value)}
                      placeholder="Network (e.g. Bitcoin Mainnet)"
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-[#F4F1EA]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      type="text"
                      required
                      value={addAddress}
                      onChange={(e) => setAddAddress(e.target.value)}
                      placeholder="Receiving Wallet Address"
                      className="sm:col-span-2 bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs font-mono text-[#F4F1EA]"
                    />
                    <input
                      type="number"
                      step="any"
                      min="0.0001"
                      required
                      value={addPrice}
                      onChange={(e) => setAddPrice(e.target.value)}
                      placeholder="USD Rate (e.g. 1.00)"
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs font-mono text-[#F4F1EA]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      value={addConfTime}
                      onChange={(e) => setAddConfTime(e.target.value)}
                      placeholder="Confirmation Time (e.g. ~15 seconds)"
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-[#F4F1EA]"
                    />
                    <input
                      type="text"
                      value={addNote}
                      onChange={(e) => setAddNote(e.target.value)}
                      placeholder="Treasury settlement note"
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-[#F4F1EA]"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddWallet(false)}
                      className="px-4 py-2 text-xs text-[#9CA3AF]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#D4AF37] text-[#080A0D] text-xs font-semibold rounded-lg"
                    >
                      Add Wallet
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-4">
                {walletsForm.map((wallet, idx) => (
                  <div
                    key={wallet.id}
                    className="p-5 rounded-xl bg-[#0F131A] border border-white/10 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-white/10">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-semibold text-[#D4AF37]">
                          {wallet.symbol}
                        </span>
                        <span className="text-sm font-medium text-[#F4F1EA]">
                          {wallet.name}
                        </span>
                        <span className="text-xs text-[#8892A0]">· {wallet.network}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 text-xs text-[#C4C8D0] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={wallet.enabled}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setWalletsForm((prev) =>
                                prev.map((w, i) => (i === idx ? { ...w, enabled: checked } : w))
                              );
                            }}
                            className="accent-[#D4AF37]"
                          />
                          <span>Active</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => handleDeleteWallet(wallet.id)}
                          aria-label={`Delete ${wallet.symbol} wallet`}
                          className="p-1.5 text-[#9CA3AF] hover:text-[#FCA5A5]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      <div className="md:col-span-6">
                        <label className="block text-[11px] text-[#9CA3AF] mb-1">
                          Receiving Wallet Address
                        </label>
                        <input
                          type="text"
                          value={wallet.address}
                          onChange={(e) => {
                            const val = e.target.value;
                            setWalletsForm((prev) =>
                              prev.map((w, i) => (i === idx ? { ...w, address: val } : w))
                            );
                          }}
                          className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs font-mono text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-[11px] text-[#9CA3AF] mb-1">
                          Network Label
                        </label>
                        <input
                          type="text"
                          value={wallet.network}
                          onChange={(e) => {
                            const val = e.target.value;
                            setWalletsForm((prev) =>
                              prev.map((w, i) => (i === idx ? { ...w, network: val } : w))
                            );
                          }}
                          className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-[11px] text-[#9CA3AF] mb-1">
                          Reference Rate (USD)
                        </label>
                        <input
                          type="number"
                          step="any"
                          min="0.0001"
                          value={wallet.usdPrice}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 1;
                            setWalletsForm((prev) =>
                              prev.map((w, i) => (i === idx ? { ...w, usdPrice: val } : w))
                            );
                          }}
                          className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs font-mono tabular-nums text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 4: BROWSE, FILTER & PUBLISH VERIFIED DONOR REVIEWS */}
          {activeTab === 'reviews' && (
            <div className="space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#F4F1EA]">
                    Patron Ledger Reviews Manager
                  </h2>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    Browse, search, filter, moderate, and publish verified donor reviews directly into the public Patron Ledger.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewReviewForm((s) => !s)}
                  className="px-4 py-2 bg-[#D4AF37] hover:bg-[#E5C76B] text-[#080A0D] rounded-lg text-xs font-semibold flex items-center gap-1.5 self-start lg:self-auto whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Publish Verified Donor Review</span>
                </button>
              </div>

              {showNewReviewForm && (
                <form
                  onSubmit={handlePublishAdminReview}
                  className="p-6 rounded-xl bg-[#0F131A] border border-[#D4AF37]/40 space-y-4"
                >
                  <h3 className="font-serif text-xl font-semibold text-[#F4F1EA]">
                    Publish New Verified Review Directly to Patron Ledger
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      type="text"
                      required
                      value={newRevName}
                      onChange={(e) => setNewRevName(e.target.value)}
                      placeholder="Donor Full Name"
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-[#F4F1EA]"
                    />
                    <input
                      type="text"
                      value={newRevRole}
                      onChange={(e) => setNewRevRole(e.target.value)}
                      placeholder="Role (e.g. Managing Director)"
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-[#F4F1EA]"
                    />
                    <input
                      type="text"
                      value={newRevOrg}
                      onChange={(e) => setNewRevOrg(e.target.value)}
                      placeholder="Organization / City"
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-[#F4F1EA]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <select
                      value={newRevMethod}
                      onChange={(e) => setNewRevMethod(e.target.value as 'PayPal' | 'Crypto')}
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-[#F4F1EA]"
                    >
                      <option value="PayPal">PayPal</option>
                      <option value="Crypto">Crypto</option>
                    </select>
                    <input
                      type="number"
                      min={10}
                      value={newRevAmount}
                      onChange={(e) => setNewRevAmount(Number(e.target.value))}
                      placeholder="Amount USD"
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs font-mono text-[#F4F1EA]"
                    />
                    <select
                      value={newRevRegion}
                      onChange={(e) => setNewRevRegion(e.target.value)}
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-[#F4F1EA]"
                    >
                      {COUNTRY_MISSIONS.map((m) => (
                        <option key={m.id} value={`${m.country} · ${m.categories[0]}`}>
                          {m.country} · {m.categories[0]}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newRevRating}
                      onChange={(e) => setNewRevRating(Number(e.target.value))}
                      className="bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-[#F4F1EA]"
                    >
                      <option value={5}>5 Stars</option>
                      <option value={4}>4 Stars</option>
                      <option value={3}>3 Stars</option>
                    </select>
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={newRevQuote}
                    onChange={(e) => setNewRevQuote(e.target.value)}
                    placeholder="Verified donor testimonial statement..."
                    className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-[#F4F1EA]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewReviewForm(false)}
                      className="px-4 py-2 text-xs text-[#9CA3AF]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#D4AF37] text-[#080A0D] text-xs font-semibold rounded-lg"
                    >
                      Publish to Patron Ledger
                    </button>
                  </div>
                </form>
              )}

              {/* Search & Multi-Filter Bar */}
              <div className="p-4 rounded-xl bg-[#0F131A] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-3.5 h-3.5 text-[#8892A0] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={revSearch}
                    onChange={(e) => setRevSearch(e.target.value)}
                    placeholder="Filter by donor name, country, or quote..."
                    className="w-full bg-[#080A0D] border border-white/15 rounded-lg pl-8 pr-3 py-2 text-xs text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center p-0.5 bg-[#080A0D] border border-white/10 rounded-lg">
                    {(['All', 'PayPal', 'Crypto'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setRevMethodFilter(m)}
                        className={`px-3 py-1 rounded text-xs font-medium ${
                          revMethodFilter === m
                            ? 'bg-[#D4AF37] text-[#080A0D]'
                            : 'text-[#9CA3AF] hover:text-[#F4F1EA]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center p-0.5 bg-[#080A0D] border border-white/10 rounded-lg">
                    {(['All', 'published', 'hidden'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setRevStatusFilter(st)}
                        className={`px-3 py-1 rounded text-xs font-medium capitalize ${
                          revStatusFilter === st
                            ? 'bg-[#1D2738] text-[#93C5FD]'
                            : 'text-[#9CA3AF] hover:text-[#F4F1EA]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {filteredReviews.length === 0 ? (
                  <div className="p-10 rounded-xl bg-[#0F131A] border border-white/10 text-center text-xs text-[#8892A0]">
                    No donor reviews match the active filters.
                  </div>
                ) : (
                  filteredReviews.map((r) => (
                    <div
                      key={r.id}
                      className="p-5 rounded-xl bg-[#0F131A] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[#F4F1EA]">{r.name}</span>
                          <span className="text-[#8892A0]">·</span>
                          <span className="text-[#9CA3AF]">
                            {r.role} ({r.organization})
                          </span>
                          <span className="text-[#8892A0]">·</span>
                          <span className="font-mono text-[#93C5FD]">{r.paymentDetail}</span>
                          <span className="text-[#8892A0]">·</span>
                          <span
                            className={
                              r.status === 'published'
                                ? 'text-[#4ADE80] font-medium'
                                : 'text-[#FBBF24] font-medium'
                            }
                          >
                            {r.status === 'published' ? 'Published' : 'Hidden'}
                          </span>
                        </div>
                        <p className="text-xs text-[#D6DBE4] mt-2 leading-relaxed">“{r.quote}”</p>
                        <div className="mt-2 flex items-center gap-3 text-[11px] text-[#8892A0]">
                          <span className="flex items-center gap-0.5 text-[#D4AF37]">
                            {Array.from({ length: r.rating }).map((_, i) => (
                              <Star key={i} className="w-3 h-3 fill-[#D4AF37]" />
                            ))}
                          </span>
                          <span>{r.regionFunded}</span>
                          <span>{r.date}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleReviewStatus(r)}
                          className="px-3 py-1.5 bg-[#161C26] hover:bg-[#202938] border border-white/10 rounded text-xs font-medium text-[#E5E7EB] flex items-center gap-1.5 whitespace-nowrap"
                        >
                          {r.status === 'published' ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Hide</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5 text-[#4ADE80]" />
                              <span>Publish</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(r.id)}
                          aria-label={`Delete review by ${r.name}`}
                          className="p-2 bg-[#161C26] hover:bg-[#3B1818] border border-white/10 rounded text-[#9CA3AF] hover:text-[#FCA5A5]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* SECTION 5: ADMIN SECURITY */}
          {activeTab === 'security' && (
            <form
              onSubmit={handleChangePassword}
              className="max-w-lg rounded-xl bg-[#0F131A] border border-white/10 p-6 lg:p-8 space-y-4"
            >
              <h2 className="font-serif text-2xl font-semibold text-[#F4F1EA]">
                Rotate Administrator Password
              </h2>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Passwords are salted and hashed server-side using scrypt. Environment variable overrides (`ADMIN_PASSWORD`) take precedence when configured.
              </p>

              <div>
                <label htmlFor="sec-new" className="block text-xs text-[#9CA3AF] mb-1">
                  New Password (minimum 8 characters)
                </label>
                <input
                  id="sec-new"
                  type="password"
                  required
                  minLength={8}
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-[#F4F1EA]"
                />
              </div>

              <div>
                <label htmlFor="sec-confirm" className="block text-xs text-[#9CA3AF] mb-1">
                  Confirm New Password
                </label>
                <input
                  id="sec-confirm"
                  type="password"
                  required
                  minLength={8}
                  value={confirmAdminPassword}
                  onChange={(e) => setConfirmAdminPassword(e.target.value)}
                  className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-[#F4F1EA]"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 bg-[#D4AF37] hover:bg-[#E5C76B] text-[#080A0D] text-xs font-semibold rounded-lg"
              >
                Update Password
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
};
