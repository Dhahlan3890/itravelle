import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

type NavChild = { to: string; label: string }
type NavGroup = { key: string; label: string; icon: string; children?: NavChild[]; to?: string }

const NAV: NavGroup[] = [
  {
    key: 'operations',
    label: 'Operations',
    icon: '◆',
    children: [
      { to: '/leads', label: 'Leads' },
    ],
  },
  {
    key: 'clients',
    label: 'Clients',
    icon: '○',
    children: [
      { to: '/clients', label: 'Manage Clients' },
    ],
  },
  {
    key: 'finance',
    label: 'Finance',
    icon: '$',
    children: [
      { to: '/finance/invoices', label: 'Invoices (Proforma / Tax)' },
      { to: '/finance/payments-in', label: 'Payments In (Receivables)' },
      { to: '/finance/payments-out', label: 'Payments Out (Payables)' },
      { to: '/finance/bank-reconciliation', label: 'Bank Reconciliation' },
      { to: '/finance/statements', label: 'Client / Supplier Statements' },
      { to: '/finance/running-balances', label: 'Running Balances' },
      { to: '/finance/ledger', label: 'Ledger' },
      { to: '/finance/profit-loss', label: 'Profit & Loss' },
      { to: '/finance/currencies', label: 'Currencies & Exchange Rates' },
    ],
  },
  { key: 'travelers', label: 'Travelers', icon: '⬢', to: '/travelers' },
  {
    key: 'data',
    label: 'Data',
    icon: 'T',
    children: [
      { to: '/data/countries-cities', label: 'Countries & Cities' },
      { to: '/data/airports', label: 'Airports' },
      { to: '/data/hotels', label: 'Hotels' },
      { to: '/data/suppliers', label: 'Suppliers' },
    ],
  },
  {
    key: 'settings',
    label: 'Settings',
    icon: '⚙',
    children: [
      { to: '/settings/page-export', label: 'Page / Export Setups' },
      { to: '/settings/custom-fields', label: 'Custom Fields' },
    ],
  },
]

export default function Sidebar() {
  const { user, clear } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState<Record<string, boolean>>({ operations: true })

  const logout = () => {
    clear()
    nav('/login')
  }

  const initials = (user?.first_name?.[0] || user?.username?.[0] || 'A').toUpperCase()
  const displayName = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.username || 'Admin'
  const orgLabel = 'Luxury Explorers'

  return (
    <aside className="w-60 shrink-0 bg-[#1a1714] text-slate-100 flex flex-col">
      {/* Logo */}
      <div className="px-5 pt-6 pb-5 flex items-center gap-2.5">
        <span className="text-brand-400 text-lg leading-none">✈</span>
        <div>
          <div className="text-[13px] font-semibold tracking-[0.18em] text-white">ITRAVELLE</div>
          <div className="text-[9px] tracking-[0.28em] text-stone-400 mt-0.5">THE FUTURE OF TRAVEL</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto">
        {NAV.map((n) => {
          if (n.children) {
            const isOpen = open[n.key]
            return (
              <div key={n.key}>
                <button
                  onClick={() => setOpen((s) => ({ ...s, [n.key]: !s[n.key] }))}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] text-slate-200 hover:bg-stone-800/70 transition"
                >
                  <span className="w-4 text-center text-stone-400">{n.icon}</span>
                  <span className="flex-1 text-left">{n.label}</span>
                  <span className={`text-stone-500 text-[10px] transition ${isOpen ? 'rotate-90' : ''}`}>▸</span>
                </button>
                {isOpen && (
                  <div className="ml-7 mt-0.5 space-y-0.5 border-l border-stone-800/60 pl-3">
                    {n.children.map((c) => (
                      <NavLink
                        key={c.to}
                        to={c.to}
                        end={c.to === '/'}
                        className={({ isActive }) =>
                          `block px-2.5 py-1.5 rounded text-[12.5px] ${
                            isActive ? 'bg-brand-500/15 text-brand-300 font-medium' : 'text-slate-400 hover:text-slate-100'
                          }`
                        }
                      >
                        {c.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            )
          }
          return (
            <NavLink
              key={n.key}
              to={n.to!}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] transition ${
                  isActive ? 'bg-stone-800/70 text-white' : 'text-slate-300 hover:bg-stone-800/70'
                }`
              }
            >
              <span className="w-4 text-center text-stone-400">{n.icon}</span>
              <span className="flex-1">{n.label}</span>
              <span className="text-stone-500 text-[10px]">▸</span>
            </NavLink>
          )
        })}
      </nav>

      {/* Admin Console */}
      <div className="px-3 pb-2">
        <NavLink
          to="/ops"
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-3 py-2 rounded-md text-[12.5px] border-t border-stone-800/60 pt-3 ${
              isActive ? 'text-brand-300' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <span className="text-stone-500">◎</span>
          Admin Console
        </NavLink>
      </div>

      {/* User footer */}
      <div className="px-3 pb-4 pt-2 border-t border-stone-800/60">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 grid place-items-center text-stone-900 text-[13px] font-semibold shadow-inner">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-medium text-white truncate">{displayName}</div>
            <div className="text-[10.5px] text-stone-400 truncate">{orgLabel}</div>
          </div>
        </div>
        <button
          onClick={logout}
          className="mt-1 w-full flex items-center gap-2 px-3 py-1.5 rounded text-[11.5px] text-stone-400 hover:text-slate-100 hover:bg-stone-800/50"
        >
          <span>↵</span> Sign out
        </button>
      </div>
    </aside>
  )
}
