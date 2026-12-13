import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import "../styles/Dashboard.css";
import Sidebar from '../components/Sidebar'
import DataKamar from './DataKamar'
import Penghuni from './penghuni'
import DataSewa from './DataSewa'
import Pembayaran from './Pembayaran'
import LaporanKeuangan from './LaporanKeuangan'
import NotifikasiTelegram from './NotifikasiTelegram'
import Pengaturan from './Pengaturan'
import { apiRequest } from '../services/api'

// ==========================================
// FORMAT RUPIAH
// ==========================================

const rupiah = (angka) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0)

// ==========================================
// FORMAT TANGGAL
// ==========================================

const tanggal = (value) => {
  if (!value) return '-'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return String(value)
  }

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// ==========================================
// MEMASTIKAN DATA BERBENTUK ARRAY
// ==========================================

const ambilArray = (data) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.data)) return data.data
  if (Array.isArray(data?.items)) return data.items
  return []
}

function Dashboard({ tokenAdmin, onLogout }) {
  const location = useLocation()
  const daftarHalaman = {
    '/admin': 'Dashboard',
    '/admin/kamar': 'Data Kamar',
    '/admin/penghuni': 'Data Penghuni',
    '/admin/sewa': 'Data Sewa',
    '/admin/pembayaran': 'Pembayaran',
    '/admin/laporan-keuangan': 'Laporan Keuangan',
    '/admin/notifikasi-telegram': 'Notifikasi Telegram',
    '/admin/pengaturan': 'Pengaturan',
  }
  const halamanAktif = daftarHalaman[location.pathname] || 'Dashboard'
  const [sedangLogout, setSedangLogout] = useState(false)
  const [loading, setLoading] = useState(true)
  const [errorData, setErrorData] = useState('')

  const [kamar, setKamar] = useState([])
  const [penghuni, setPenghuni] = useState([])
  const [sewa, setSewa] = useState([])
  const [pembayaran, setPembayaran] = useState([])
  const [tagihan, setTagihan] = useState([])
  const [aktivitas, setAktivitas] = useState([])
  const [pengaturan, setPengaturan] = useState({})


  // ==========================================
  // MEMUAT DATA DARI BACKEND
  // ==========================================

  async function muatDashboard() {
    setLoading(true)
    setErrorData('')

    const pekerjaan = [
      ['kamar', 'getAllKamar', setKamar],
      ['penghuni', 'getAllPenghuni', setPenghuni],
      ['sewa', 'getAllSewa', setSewa],
      ['pembayaran', 'getAllPembayaran', setPembayaran],
      ['tagihan', 'getAllTagihan', setTagihan],
      ['aktivitas', 'getAllRiwayatAktivitas', setAktivitas],
      ['pengaturan', 'getKonfigurasiKost', setPengaturan],
    ]

    const hasil = await Promise.allSettled(
      pekerjaan.map(([, aksi]) =>
        apiRequest(aksi, {}, tokenAdmin)
      )
    )

    hasil.forEach((result, index) => {
      const [nama, , setter] = pekerjaan[index]

      if (result.status === 'fulfilled') {
        if (nama === 'pengaturan') {
          setter(result.value || {})
        } else {
          setter(ambilArray(result.value))
        }
      } else {
        console.error(
          `Gagal mengambil ${nama}:`,
          result.reason
        )

        setErrorData((sebelumnya) =>
          sebelumnya ||
          `Sebagian data ${nama} belum berhasil dimuat.`
        )
      }
    })

    setLoading(false)
  }

  useEffect(() => {
    if (tokenAdmin) {
      muatDashboard()
    }
  }, [tokenAdmin])

  // ==========================================
  // LOGOUT
  // ==========================================
  async function handleLogout() {
    const konfirmasi = window.confirm(
      'Apakah kamu yakin ingin keluar dari KOSTARA?'
    )

    if (!konfirmasi) return
    setSedangLogout(true)
    try {
      await onLogout()
    } finally {
      setSedangLogout(false)
    }
  }


  // ==========================================
  // STATISTIK KAMAR DAN PENGHUNI
  // ==========================================

  const statistik = useMemo(() => {
    const total = kamar.length

    const terisi = kamar.filter((item) =>
      String(item.status_kamar || '')
        .trim()
        .toLowerCase() === 'terisi'
    ).length

    const penghuniAktif = penghuni.filter((item) =>
      String(item.status_penghuni || '')
        .trim()
        .toLowerCase() === 'aktif'
    ).length

    return [
      {
        ikon: '▣',
        angka: total,
        label: 'Total Kamar',
      },
      {
        ikon: '♧',
        angka: terisi,
        label: 'Kamar Terisi',
      },
      {
        ikon: '⌂',
        angka: total - terisi,
        label: 'Kamar Kosong',
      },
      {
        ikon: '♙',
        angka: penghuniAktif,
        label: 'Total Penghuni Aktif',
      },
    ]
  }, [kamar, penghuni])

  // ==========================================
  // PEMBAYARAN TERBARU
  // ==========================================

  const pembayaranTerbaru = useMemo(() => {
    return [...pembayaran]
      .sort((a, b) =>
        new Date(b.tanggal_bayar || 0) -
        new Date(a.tanggal_bayar || 0)
      )
      .slice(0, 5)
  }, [pembayaran])

  // ==========================================
  // TAGIHAN TERLAMBAT
  // ==========================================

  const tagihanTerlambat = useMemo(() => {
    const sekarang = new Date()

    return tagihan
      .filter((item) => {
        const sisa = Number(item.sisa_tagihan) || 0
        const jatuhTempo = new Date(
          item.tanggal_jatuh_tempo
        )

        return (
          sisa > 0 &&
          !Number.isNaN(jatuhTempo.getTime()) &&
          jatuhTempo <= sekarang
        )
      })
      .sort((a, b) =>
        new Date(a.tanggal_jatuh_tempo) -
        new Date(b.tanggal_jatuh_tempo)
      )
      .slice(0, 5)
  }, [tagihan])

  // ==========================================
  // GRAFIK PEMASUKAN 6 BULAN
  // ==========================================

  const grafik = useMemo(() => {
    const sekarang = new Date()
    const daftarBulan = []

    for (let i = 5; i >= 0; i--) {
      const date = new Date(
        sekarang.getFullYear(),
        sekarang.getMonth() - i,
        1
      )

      const total = pembayaran.reduce((sum, item) => {
        const tgl = new Date(item.tanggal_bayar)

        if (
          !Number.isNaN(tgl.getTime()) &&
          tgl.getMonth() === date.getMonth() &&
          tgl.getFullYear() === date.getFullYear()
        ) {
          return sum + (
            Number(item.jumlah_bayar) || 0
          )
        }

        return sum
      }, 0)

      daftarBulan.push({
        label: date.toLocaleDateString('id-ID', {
          month: 'short',
        }),
        total,
      })
    }

    return daftarBulan
  }, [pembayaran])

  const totalPemasukan = grafik.reduce(
    (sum, item) => sum + item.total,
    0
  )

  const nilaiMaksimum = Math.max(
    ...grafik.map((item) => item.total),
    0
  )

  const skalaGrafik = nilaiMaksimum > 0
    ? nilaiMaksimum
    : 1

  const titikGrafik = grafik
    .map((item, index) => {
      const x = 30 + index * 168

      const y = nilaiMaksimum > 0
        ? 155 - (item.total / skalaGrafik) * 125
        : 155

      return `${x},${y}`
    })
    .join(' ')

  // ==========================================
  // STATUS PEMBAYARAN
  // ==========================================

  const totalLunas = tagihan.filter((item) =>
    String(item.status_tagihan || '')
      .trim()
      .toLowerCase() === 'lunas'
  ).length

  const totalBelumLunas = tagihan.filter((item) =>
    ['belum lunas', 'sebagian'].includes(
      String(item.status_tagihan || '')
        .trim()
        .toLowerCase()
    )
  ).length

  const jumlahTagihan = totalLunas + totalBelumLunas

  const persentaseLunas = jumlahTagihan > 0
    ? Math.round(
        (totalLunas / jumlahTagihan) * 100
      )
    : 0

  const warnaDonut = jumlahTagihan === 0
    ? '#e8edf3'
    : `conic-gradient(
        #233f70 ${persentaseLunas}%,
        #f5aa3e ${persentaseLunas}% 100%
      )`

  // ==========================================
  // PENGATURAN KOS
  // ==========================================

  function konfigurasi(key, fallback) {
    if (Array.isArray(pengaturan)) {
      const ditemukan = pengaturan.find(
        (item) => item.key === key
      )

      return ditemukan?.value || fallback
    }

    return pengaturan?.[key] || fallback
  }

  const namaKos = pengaturan?.nama_kos ?? ''
  const alamatKos = pengaturan?.alamat_kos ?? ''
  const hargaKos = pengaturan?.harga_kos ?? ''

  // ==========================================
  // PENCARIAN DATA RELASI
  // ==========================================

  function cariNamaPenghuni(id) {
    const ditemukan = penghuni.find(
      (item) =>
        String(item.id_penghuni) === String(id)
    )

    return ditemukan?.nama_penghuni || 'Penghuni'
  }

  function cariNamaKamar(id) {
    const ditemukan = kamar.find(
      (item) =>
        String(item.id_kamar) === String(id)
    )

    return ditemukan?.nomor_kamar
      ? `Kamar ${String(
          ditemukan.nomor_kamar
        ).padStart(2, '0')}`
      : '-'
  }

  function cariDataSewa(idTagihan) {
    const invoice = tagihan.find(
      (item) =>
        String(item.id_tagihan) === String(idTagihan)
    )

    if (!invoice) return null

    return sewa.find(
      (item) =>
        String(item.id_sewa) === String(invoice.id_sewa)
    ) || null
  }

  // ==========================================
  // TAMPILAN UTAMA
  // ==========================================

  return (
    <div className="dashboard-layout">
      <Sidebar
        handleLogout={handleLogout}
        sedangLogout={sedangLogout}
        namaKos={pengaturan?.nama_kos || 'KOSTARA'}
      />

      {/* KONTEN UTAMA */}
      <main className="dashboard-main">

        <header className="topbar">

          <div>
            <span>SISTEM MANAJEMEN KOS</span>
            <strong>{halamanAktif}</strong>
          </div>

          <div className="topbar-right">

            <span className="local-status">
              ● Terhubung
            </span>
            <span className="top-admin">
             ADMIN KOSTARA
            </span>

          </div>

        </header>

        {/* =================================
            HALAMAN DASHBOARD
        ================================= */}

        {halamanAktif === 'Dashboard' && (
          <section className="dashboard-content">

            <div className="dashboard-page-heading">

              <div>
                <span>RINGKASAN KOSTARA</span>

                <h1>Dashboard</h1>

                <p>
                  Pantau kondisi kos dan aktivitas
                  pembayaran dalam satu halaman.
                </p>
              </div>

              <button
                className="refresh-dashboard"
                onClick={muatDashboard}
                disabled={loading}
                type="button"
              >
                ↻ {loading ? 'Memuat...' : 'Perbarui Data'}
              </button>

            </div>

            {errorData && (
              <div className="dashboard-warning">
                {errorData}
              </div>
            )}

            {/* KARTU STATISTIK */}
            <div className="dashboard-stats">

              {statistik.map((item) => (
                <article
                  className="stat-card"
                  key={item.label}
                >

                  <div className="stat-icon">
                    {item.ikon}
                  </div>

                  <div>
                    <strong>
                      {loading ? '...' : item.angka}
                    </strong>

                    <span>{item.label}</span>
                  </div>

                </article>
              ))}

            </div>

            {/* GRAFIK DAN STATUS PEMBAYARAN */}
            <div className="dashboard-grid dashboard-grid-top">

              <section className="information-card chart-card">

                <div className="card-heading">
                  <div>
                    <h3>
                      ▥ &nbsp; Grafik Pemasukan Bulanan
                    </h3>

                    <p>
                      Total pembayaran dalam enam bulan terakhir
                    </p>
                  </div>
                </div>

                <div className="chart-area">

                  <div className="chart-labels">

                    <span>
                      {rupiah(nilaiMaksimum)}
                    </span>

                    <span>
                      {rupiah(nilaiMaksimum * 0.66)}
                    </span>

                    <span>
                      {rupiah(nilaiMaksimum * 0.33)}
                    </span>

                    <span>Rp0</span>

                  </div>

                  <svg
                    className="income-chart"
                    viewBox="0 0 900 180"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label="Grafik pemasukan enam bulan terakhir"
                  >

                    <defs>
                      <linearGradient
                        id="incomeFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >

                        <stop
                          offset="0%"
                          stopColor="#49689e"
                          stopOpacity=".28"
                        />

                        <stop
                          offset="100%"
                          stopColor="#49689e"
                          stopOpacity=".02"
                        />

                      </linearGradient>
                    </defs>

                    {[30, 72, 114, 155].map((y) => (
                      <line
                        key={y}
                        x1="30"
                        y1={y}
                        x2="870"
                        y2={y}
                        stroke="#e7edf4"
                        strokeDasharray="5 6"
                      />
                    ))}

                    <polygon
                      points={`30,155 ${titikGrafik} 870,155`}
                      fill="url(#incomeFill)"
                    />

                    <polyline
                      points={titikGrafik}
                      fill="none"
                      stroke="#49689e"
                      strokeWidth="4"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />

                  </svg>

                </div>

                <div className="chart-months">
                  {grafik.map((item, index) => (
                    <span key={`${item.label}-${index}`}>
                      {item.label}
                    </span>
                  ))}
                </div>

                <p className="chart-total">
                  Total pemasukan:{' '}
                  <strong>{rupiah(totalPemasukan)}</strong>
                </p>

              </section>

              {/* DIAGRAM PEMBAYARAN */}
              <section className="information-card payment-status-card">

                <div className="card-heading">
                  <div>
                    <h3>
                      ◷ &nbsp; Status Pembayaran
                    </h3>

                    <p>
                      Ringkasan status seluruh tagihan
                    </p>
                  </div>
                </div>

                <div
                  className="payment-donut"
                  style={{
                    background: warnaDonut,
                  }}
                >

                  <div className="donut-center">

                    <strong>
                      {loading
                        ? '...'
                        : jumlahTagihan > 0
                          ? `${persentaseLunas}%`
                          : '-'
                      }
                    </strong>

                    <span>
                      {jumlahTagihan > 0
                        ? 'LUNAS'
                        : 'BELUM ADA DATA'
                      }
                    </span>

                  </div>

                </div>

                <div className="payment-legend">

                  <span>
                    <i className="legend-lunas"></i>
                    Lunas
                    <b>{totalLunas} tagihan</b>
                  </span>

                  <span>
                    <i className="legend-belum"></i>
                    Belum lunas
                    <b>{totalBelumLunas} tagihan</b>
                  </span>

                </div>

              </section>

            </div>

            {/* PEMBAYARAN DAN JATUH TEMPO */}
            <div className="dashboard-grid dashboard-grid-bottom">

              <section className="information-card table-card">

                <div className="card-heading">
                  <div>
                    <h3>
                      ▣ &nbsp; Pembayaran Terbaru
                    </h3>

                    <p>
                      {pembayaranTerbaru.length}
                      {' '}transaksi terakhir
                    </p>
                  </div>
                </div>

                <div className="dashboard-table-scroll">

                  <table className="dashboard-table">

                    <thead>
                      <tr>
                        <th>PENGHUNI</th>
                        <th>KAMAR</th>
                        <th>TANGGAL</th>
                        <th>NOMINAL</th>
                        <th>METODE</th>
                      </tr>
                    </thead>

                    <tbody>

                      {pembayaranTerbaru.map((item) => {
                        const dataSewa = cariDataSewa(
                          item.id_tagihan
                        )

                        return (
                          <tr key={item.id_pembayaran}>

                            <td>
                              {cariNamaPenghuni(
                                dataSewa?.id_penghuni
                              )}
                            </td>

                            <td>
                              {cariNamaKamar(
                                dataSewa?.id_kamar
                              )}
                            </td>

                            <td>
                              {tanggal(item.tanggal_bayar)}
                            </td>

                            <td>
                              <strong>
                                {rupiah(item.jumlah_bayar)}
                              </strong>
                            </td>

                            <td>
                              {item.metode_pembayaran || '-'}
                            </td>

                          </tr>
                        )
                      })}

                      {!loading &&
                        pembayaranTerbaru.length === 0 && (
                          <tr>
                            <td
                              colSpan="5"
                              className="table-empty"
                            >
                              Belum ada transaksi pembayaran.
                            </td>
                          </tr>
                        )}

                    </tbody>

                  </table>

                </div>

              </section>

              {/* JATUH TEMPO */}
              <section className="information-card due-card">

                <div className="card-heading">
                  <div>
                    <h3>
                      ♧ &nbsp; Mendekati Jatuh Tempo
                    </h3>

                    <p>
                      Tagihan belum lunas yang sudah jatuh tempo
                    </p>
                  </div>
                </div>

                <div className="due-list">

                  {tagihanTerlambat.map((item) => {
                    const dataSewa = cariDataSewa(
                      item.id_tagihan
                    )

                    return (
                      <div
                        className="due-item"
                        key={item.id_tagihan}
                      >

                        <div className="due-icon">
                          ♧
                        </div>

                        <div className="due-description">

                          <strong>
                            {cariNamaPenghuni(
                              dataSewa?.id_penghuni
                            )}
                          </strong>

                          <span>
                            {cariNamaKamar(
                              dataSewa?.id_kamar
                            )}
                          </span>

                          <small>
                            {tanggal(item.tanggal_jatuh_tempo)}
                          </small>

                        </div>

                        <div className="due-amount">

                          <strong>
                            {rupiah(item.sisa_tagihan)}
                          </strong>

                          <span>Belum lunas</span>

                        </div>

                      </div>
                    )
                  })}

                  {!loading &&
                    tagihanTerlambat.length === 0 && (
                      <div className="table-empty">
                        Tidak ada tagihan terlambat.
                      </div>
                    )}

                </div>

              </section>

            </div>

            {/* AKTIVITAS DAN INFORMASI KOS */}
            <div className="dashboard-grid dashboard-grid-bottom">

              <section className="information-card activity-card">

                <div className="card-heading">
                  <div>
                    <h3>
                      ◷ &nbsp; Aktivitas Terbaru
                    </h3>

                    <p>
                      Riwayat aktivitas admin di dalam sistem
                    </p>
                  </div>
                </div>

                <div className="activity-list">

                  {aktivitas.slice(-6).reverse().map(
                    (item, index) => (
                      <div
                        className="activity-item"
                        key={item.id_aktivitas || index}
                      >

                        <span className="activity-dot">
                          ●
                        </span>

                        <div>

                          <strong>
                            {item.aktivitas || 'Aktivitas sistem'}
                          </strong>

                          <p>
                            {item.detail || '-'}
                          </p>

                          <small>
                            {tanggal(item.waktu)}
                          </small>

                        </div>

                      </div>
                    )
                  )}

                  {!loading && aktivitas.length === 0 && (
                    <div className="table-empty">
                      Belum ada aktivitas terbaru.
                    </div>
                  )}

                </div>

              </section>

              <div className="dashboard-side-information">

                {/* INFORMASI KOS */}
                <section className="information-card">

                  <div className="card-heading">
                    <h3>
                      ⓘ &nbsp; Informasi Kos
                    </h3>
                  </div>

                  <div className="information-item">
                    <span>Nama Kos</span>
                    <strong>{namaKos}</strong>
                  </div>

                  <div className="information-item">
                    <span>Alamat</span>
                    <strong>{alamatKos}</strong>
                  </div>

                  <div className="information-item">
                    <span>Harga sewa</span>
                    <strong>{rupiah(hargaKos)}</strong>
                  </div>

                </section>
              </div>
            </div>
          </section>
        )}

        {/* =================================
            HALAMAN DATA KAMAR
        ================================= */}

        {halamanAktif === 'Data Kamar' && (
          <DataKamar
            tokenAdmin={tokenAdmin}
          />
        )}

        {/* =================================
            HALAMAN DATA PENGHUNI
        ================================= */}

        {halamanAktif === 'Data Penghuni' && (
          <Penghuni
            tokenAdmin={tokenAdmin}
          />
        )}

        {/* =================================
            HALAMAN DATA SEWA
        ================================= */}

        {halamanAktif === 'Data Sewa' && (
          <DataSewa
            tokenAdmin={tokenAdmin}
            penghuni={penghuni}
            kamar={kamar}
            sewa={sewa}
            muatDashboard={muatDashboard}
          />
        )}

        {/* =================================
            HALAMAN PEMBAYARAN
        ================================= */}

        {halamanAktif === 'Pembayaran' && (
          <Pembayaran
            tokenAdmin={tokenAdmin}
          />
        )}

        {/* =================================
            HALAMAN LAPORAN KEUANGAN
        ================================= */}

        {halamanAktif === 'Laporan Keuangan' && (
          <LaporanKeuangan tokenAdmin={tokenAdmin} />
        )}

        {/* =================================
            HALAMAN NOTIFIKASI TELEGRAM
        ================================= */}

        {halamanAktif === 'Notifikasi Telegram' && (
          <NotifikasiTelegram
            tokenAdmin={tokenAdmin}
            penghuni={penghuni}
            sewa={sewa}
            tagihan={tagihan}
            pembayaran={pembayaran}
            muatDashboard={muatDashboard}
          />
        )}

        {/* =================================
            HALAMAN PENGATURAN
        ================================= */}

        {halamanAktif === 'Pengaturan' && (
          <Pengaturan
            tokenAdmin={tokenAdmin}
            muatDashboard={muatDashboard}
          />
        )}

        {/* =================================
            HALAMAN LAINNYA
        ================================= */}

        {halamanAktif !== 'Dashboard' &&
          halamanAktif !== 'Data Kamar' &&
          halamanAktif !== 'Data Penghuni' &&
          halamanAktif !== 'Data Sewa' &&
          halamanAktif !== 'Pembayaran' &&
          halamanAktif !== 'Laporan Keuangan' &&
          halamanAktif !== 'Notifikasi Telegram' &&
          halamanAktif !== 'Pengaturan' && (
            <section className="dashboard-content">

              <h1>{halamanAktif}</h1>

              <p>
                Halaman {halamanAktif} akan kita bangun
                pada tahap selanjutnya.
              </p>

            </section>
          )}

      </main>

    </div>
  )
}

export default Dashboard
