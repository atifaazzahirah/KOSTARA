
import { useNavigate, useLocation } from 'react-router-dom'
import '../styles/Sidebar.css'

function Sidebar({
  handleLogout,
  sedangLogout,
  namaKos = 'KOSTARA',
}) {
  const navigate = useNavigate()
  const location = useLocation()

  const menu = [
    ['▦', 'Dashboard', '/admin'],
    ['▣', 'Data Kamar', '/admin/kamar'],
    ['♧', 'Data Penghuni', '/admin/penghuni'],
    ['▧', 'Data Sewa', '/admin/sewa'],
    ['▤', 'Pembayaran', '/admin/pembayaran'],
    ['▥', 'Laporan Keuangan', '/admin/laporan-keuangan'],
    ['◉', 'Notifikasi Telegram', '/admin/notifikasi-telegram'],
    ['⚙', 'Pengaturan', '/admin/pengaturan'],
  ]

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-symbol">
          <img
            src="/Kostara-Logo.png"
            alt="Logo KOSTARA"
          />
        </div>

        <div>
          <strong>{namaKos || 'KOSTARA'}</strong>
          <span>MANAGEMENT SYSTEM</span>
        </div>
      </div>

      <p className="menu-heading">MENU UTAMA</p>

      <nav className="sidebar-menu">
        {menu.map(([icon, label, path]) => (
          <button
            key={label}
            className={`menu-link ${
              location.pathname === path ? 'active' : ''
            }`}
            onClick={() => navigate(path)}
            type="button"
          >
            <span>{icon}</span>
            {label}
          </button>
        ))}
      </nav>

      <div className="sidebar-admin">
        <div className="admin-avatar">KT</div>

        <div>
          <strong>KOSTARA</strong>
        </div>
      </div>

      <button
        className="logout-button"
        type="button"
        onClick={handleLogout}
        disabled={sedangLogout}
      >
        {sedangLogout ? 'Keluar...' : '↪ Keluar'}
      </button>
    </aside>
  )
}

export default Sidebar
