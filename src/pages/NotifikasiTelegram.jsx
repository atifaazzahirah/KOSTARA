import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api'
import '../styles/NotifikasiTelegram.css'

function NotifikasiTelegram({ tokenAdmin }) {
  const [dashboard, setDashboard] = useState(null)
  const [notifikasi, setNotifikasi] = useState([])
  const [penghuni, setPenghuni] = useState([])
  const [tagihan, setTagihan] = useState([])
  const [sewa, setSewa] = useState([])

  const [loading, setLoading] = useState(true)
  const [mengirim, setMengirim] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')

  const [pencarian, setPencarian] = useState('')
  const [filterJenis, setFilterJenis] = useState('Semua Jenis')
  const [filterStatus, setFilterStatus] = useState('Semua Status')

  const [modalKirim, setModalKirim] = useState(false)
  const [idTagihan, setIdTagihan] = useState('')
  const [jenisNotifikasi, setJenisNotifikasi] = useState('Pengingat')

  const ambilArray = (hasil) => {
    if (Array.isArray(hasil)) return hasil
    if (Array.isArray(hasil?.data)) return hasil.data
    return []
  }

  const muatData = useCallback(async () => {
    if (!tokenAdmin) return

    setLoading(true)
    setError('')
    setSukses('')

    try {
      const hasil = await Promise.all([
        apiRequest('getTelegramDashboard', {}, tokenAdmin),
        apiRequest('getAllNotifikasi', {}, tokenAdmin),
        apiRequest('getAllTagihan', {}, tokenAdmin),
        apiRequest('getAllPenghuni', {}, tokenAdmin),
        apiRequest('getAllSewa', {}, tokenAdmin)
      ])

      const dataDashboard = hasil[0] || {}

      setDashboard(dataDashboard)
      setNotifikasi(
        ambilArray(hasil[1]).length
          ? ambilArray(hasil[1])
          : ambilArray(dataDashboard.riwayat)
      )
      setTagihan(ambilArray(hasil[2]))
      setPenghuni(
        ambilArray(hasil[3]).length
          ? ambilArray(hasil[3])
          : ambilArray(dataDashboard.penghuni)
      )
      setSewa(ambilArray(hasil[4]))

    } catch (err) {
      setError(
        err.message || 'Gagal mengambil data Telegram.'
      )
    } finally {
      setLoading(false)
    }
  }, [tokenAdmin])

  useEffect(() => {
    muatData()
  }, [muatData])

  const penghuniTerhubung = useMemo(() => {
    const dariDashboard = dashboard?.penghuni

    if (Array.isArray(dariDashboard)) {
      return dariDashboard
    }

    return penghuni.filter(item => item.telegram_chat_id)
  }, [dashboard, penghuni])

  const statistik = dashboard?.statistik || {}

  const jumlahTerkirim = statistik.pesan_terkirim ??
    notifikasi.filter(item =>
      String(item.status_kirim).toLowerCase() === 'terkirim'
    ).length

  const jumlahMenunggu = statistik.menunggu ??
    notifikasi.filter(item =>
      String(item.status_kirim).toLowerCase() === 'menunggu'
    ).length

  const jumlahGagal = statistik.gagal ??
    notifikasi.filter(item =>
      String(item.status_kirim).toLowerCase() === 'gagal'
    ).length

  const botAktif = Boolean(dashboard?.bot?.aktif)

  const cariNamaPenghuni = (idPenghuni) => {
    const item = penghuni.find(
      p => String(p.id_penghuni) === String(idPenghuni)
    )

    return item?.nama_penghuni || 'Penghuni'
  }

  const cariPenghuniTagihan = (itemTagihan) => {
    const dataSewa = sewa.find(
      s => String(s.id_sewa) === String(itemTagihan.id_sewa)
    )

    return dataSewa
      ? cariNamaPenghuni(dataSewa.id_penghuni)
      : 'Penghuni'
  }

  const daftarTagihan = tagihan.filter(item =>
    Number(item.sisa_tagihan || 0) > 0
  )

  const notifikasiTersaring = notifikasi.filter(item => {
    const nama = cariNamaPenghuni(item.id_penghuni)

    const cocokPencarian = (
      nama.toLowerCase().includes(pencarian.toLowerCase()) ||
      String(item.pesan || '').toLowerCase().includes(pencarian.toLowerCase()) ||
      String(item.jenis_notifikasi || '').toLowerCase().includes(pencarian.toLowerCase())
    )

    const cocokJenis =
      filterJenis === 'Semua Jenis' ||
      item.jenis_notifikasi === filterJenis

    const cocokStatus =
      filterStatus === 'Semua Status' ||
      item.status_kirim === filterStatus

    return cocokPencarian && cocokJenis && cocokStatus
  })

  const formatTanggal = (value) => {
    if (!value) return '-'

    const tanggal = new Date(value)

    if (isNaN(tanggal.getTime())) return String(value)

    return tanggal.toLocaleString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatRupiah = (value) => {
    return 'Rp ' + Number(value || 0).toLocaleString('id-ID')
  }

  async function handleKirim(e) {
    e.preventDefault()
    setError('')
    setSukses('')

    if (!idTagihan) {
      setError('Silakan pilih tagihan terlebih dahulu.')
      return
    }

    if (!botAktif) {
      setError('Bot Telegram belum aktif. Periksa konfigurasi bot.')
      return
    }

    setMengirim(true)

    try {
      const hasil = await apiRequest(
        'kirimNotifikasiTelegram',
        {
          id_tagihan: idTagihan,
          jenis_notifikasi: jenisNotifikasi
        },
        tokenAdmin
      )

      if (
        hasil?.success === false ||
        hasil?.status_kirim === 'Gagal'
      ) {
        throw new Error(
          hasil?.error || hasil?.message || 'Pesan gagal dikirim.'
        )
      }

      setSukses(
        hasil?.message || 'Permintaan pengiriman berhasil diproses.'
      )

      setModalKirim(false)
      setIdTagihan('')
      await muatData()

    } catch (err) {
      setError(err.message || 'Gagal mengirim notifikasi Telegram.')
    } finally {
      setMengirim(false)
    }
  }

  return (
    <section className="notifikasi-page">

      {/* HEADER */}
      <div className="notifikasi-heading">
        <div>
          <span className="notifikasi-eyebrow">
            SISTEM MANAJEMEN KOS
          </span>
          <h1>Notifikasi Telegram</h1>
          <p>
            Pantau koneksi bot, riwayat pesan, dan penghuni
            yang terhubung dengan KOSTARA.
          </p>
        </div>

        <div className="notifikasi-heading-actions">
          <button
            type="button"
            className="btn-notifikasi btn-refresh"
            onClick={muatData}
            disabled={loading}
          >
            ↻ {loading ? 'Memuat...' : 'Perbarui Data'}
          </button>

          <button
            type="button"
            className="btn-notifikasi btn-kirim"
            onClick={() => {
              setError('')
              setSukses('')
              setModalKirim(true)
            }}
          >
            + Kirim Pengingat
          </button>
        </div>
      </div>

      {error && (
        <div className="notifikasi-alert alert-error">
          {error}
        </div>
      )}

      {sukses && (
        <div className="notifikasi-alert alert-success">
          {sukses}
        </div>
      )}

      {/* STATUS BOT */}
      <div className="notifikasi-top-grid">

        <article className="notifikasi-card bot-status-card">
          <div className="notifikasi-card-heading">
            <div className="notifikasi-icon bot-icon">✈</div>

            <div>
              <h2>Status Koneksi Bot</h2>
              <p>Informasi koneksi Telegram KOSTARA</p>
            </div>

            <span className={`bot-badge ${botAktif ? 'aktif' : 'nonaktif'}`}>
              {loading ? 'Memeriksa...' : botAktif ? 'Aktif' : 'Tidak Aktif'}
            </span>
          </div>

          <div className="bot-information">
            <div>
              <span>BOT USERNAME</span>
              <strong>
                {dashboard?.bot?.username
                  ? '@' + dashboard.bot.username
                  : '-'}
              </strong>
            </div>

            <div>
              <span>NAMA PENGGUNA BOT</span>
              <strong>{dashboard?.bot?.nama || '-'}</strong>
            </div>

            <div>
              <span>JUMLAH PENGHUNI TERHUBUNG</span>
              <strong>{penghuniTerhubung.length} orang</strong>
            </div>

            <div>
              <span>STATUS BACKEND</span>
              <strong>{botAktif ? 'Terhubung' : 'Belum terverifikasi'}</strong>
            </div>
          </div>

          {dashboard?.bot?.error && (
            <p className="bot-error">
              {dashboard.bot.error}
            </p>
          )}
        </article>

        {/* JADWAL PENGINGAT */}
        <article className="notifikasi-card jadwal-card">
          <div className="notifikasi-card-heading">
            <div className="notifikasi-icon jadwal-icon">◷</div>
            <div>
              <h2>Informasi Pengingat</h2>
              <p>Pengiriman pesan kepada penghuni</p>
            </div>
          </div>

          <div className="jadwal-list">
            <div>
              <span className="jadwal-number">1</span>
              <p>Tagihan dapat dikirim melalui Telegram.</p>
            </div>

            <div>
              <span className="jadwal-number">2</span>
              <p>Pengingat pembayaran dapat dikirim oleh admin.</p>
            </div>

            <div>
              <span className="jadwal-number">3</span>
              <p>Konfirmasi pembayaran dapat dikirim kepada penghuni.</p>
            </div>
          </div>

          <p className="jadwal-note">
            Pengiriman otomatis terjadwal memerlukan konfigurasi
            trigger terpisah di Google Apps Script.
          </p>
        </article>
      </div>

      {/* STATISTIK */}
      <div className="notifikasi-statistik">

        <article className="notifikasi-stat-card">
          <div className="stat-icon stat-blue">♙</div>
          <div>
            <span>Penghuni Terhubung</span>
            <strong>{penghuniTerhubung.length}</strong>
          </div>
        </article>

        <article className="notifikasi-stat-card">
          <div className="stat-icon stat-green">➤</div>
          <div>
            <span>Pesan Terkirim</span>
            <strong>{jumlahTerkirim}</strong>
          </div>
        </article>

        <article className="notifikasi-stat-card">
          <div className="stat-icon stat-orange">◷</div>
          <div>
            <span>Menunggu Konfirmasi</span>
            <strong>{jumlahMenunggu}</strong>
          </div>
        </article>

        <article className="notifikasi-stat-card">
          <div className="stat-icon stat-red">!</div>
          <div>
            <span>Gagal Terkirim</span>
            <strong>{jumlahGagal}</strong>
          </div>
        </article>

      </div>

      {/* RIWAYAT DAN PENGHUNI */}
      <div className="notifikasi-content-grid">

        <article className="notifikasi-panel riwayat-panel">
          <div className="panel-heading">
            <div>
              <h2>Riwayat Pesan</h2>
              <p>Seluruh komunikasi yang tercatat melalui bot.</p>
            </div>
            <span className="jumlah-riwayat">
              {notifikasi.length} pesan
            </span>
          </div>

          <div className="notifikasi-filter">
            <input
              type="text"
              placeholder="Cari nama atau isi pesan..."
              value={pencarian}
              onChange={e => setPencarian(e.target.value)}
            />

            <select
              value={filterJenis}
              onChange={e => setFilterJenis(e.target.value)}
            >
              <option>Semua Jenis</option>
              <option>Tagihan</option>
              <option>Pengingat</option>
              <option>Konfirmasi Pembayaran</option>
            </select>

            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
            >
              <option>Semua Status</option>
              <option>Terkirim</option>
              <option>Menunggu</option>
              <option>Gagal</option>
            </select>
          </div>

          <div className="notifikasi-table-wrapper">
            <table className="notifikasi-table">
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Penghuni</th>
                  <th>Jenis</th>
                  <th>Pesan</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {notifikasiTersaring.map((item, index) => (
                  <tr key={item.id_notifikasi || index}>
                    <td>{formatTanggal(item.tanggal_kirim)}</td>
                    <td>{cariNamaPenghuni(item.id_penghuni)}</td>
                    <td>{item.jenis_notifikasi || '-'}</td>
                    <td className="pesan-cell">
                      {item.pesan || '-'}
                    </td>
                    <td>
                      <span className={
                        'notifikasi-status ' +
                        String(item.status_kirim || '')
                          .toLowerCase()
                          .replace(/\s+/g, '-')
                      }>
                        {item.status_kirim || '-'}
                      </span>
                    </td>
                  </tr>
                ))}

                {!loading && notifikasiTersaring.length === 0 && (
                  <tr>
                    <td colSpan="5" className="notifikasi-empty">
                      Belum ada riwayat pesan yang sesuai.
                    </td>
                  </tr>
                )}

                {loading && (
                  <tr>
                    <td colSpan="5" className="notifikasi-empty">
                      Memuat riwayat pesan...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        {/* DAFTAR PENGHUNI */}
        <article className="notifikasi-panel penghuni-panel">
          <div className="panel-heading">
            <div>
              <h2>Penghuni Terhubung</h2>
              <p>Daftar akun Telegram penghuni.</p>
            </div>

            <span className="jumlah-riwayat">
              {penghuniTerhubung.length}
            </span>
          </div>

          <div className="daftar-penghuni-telegram">
            {penghuniTerhubung.map((item, index) => (
              <div
                className="penghuni-telegram-item"
                key={item.id_penghuni || index}
              >
                <div className="penghuni-avatar">
                  {String(item.nama_penghuni || 'P')
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div className="penghuni-telegram-info">
                  <strong>{item.nama_penghuni || 'Penghuni'}</strong>
                  <span>
                    {item.status_penghuni || 'Terhubung'}
                  </span>
                </div>

                <span className="telegram-connected">
                  Terhubung
                </span>
              </div>
            ))}

            {!loading && penghuniTerhubung.length === 0 && (
              <div className="notifikasi-empty">
                Belum ada penghuni yang terhubung.
              </div>
            )}

            {loading && (
              <div className="notifikasi-empty">
                Memuat data penghuni...
              </div>
            )}
          </div>
        </article>

      </div>

      {/* MODAL KIRIM NOTIFIKASI */}
      {modalKirim && (
        <div
          className="notifikasi-modal-overlay"
          onMouseDown={e => {
            if (e.target === e.currentTarget && !mengirim) {
              setModalKirim(false)
            }
          }}
        >
          <div className="notifikasi-modal">
            <div className="notifikasi-modal-heading">
              <div>
                <h2>Kirim Notifikasi Telegram</h2>
                <p>Pilih tagihan dan jenis pesan yang akan dikirim.</p>
              </div>

              <button
                type="button"
                onClick={() => setModalKirim(false)}
                disabled={mengirim}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleKirim}>
              <label htmlFor="jenisNotifikasi">
                Jenis Notifikasi
              </label>

              <select
                id="jenisNotifikasi"
                value={jenisNotifikasi}
                onChange={e => setJenisNotifikasi(e.target.value)}
                required
              >
                <option value="Tagihan">Tagihan</option>
                <option value="Pengingat">Pengingat Pembayaran</option>
                <option value="Konfirmasi Pembayaran">
                  Konfirmasi Pembayaran
                </option>
              </select>

              <label htmlFor="pilihTagihan">
                Pilih Tagihan
              </label>

              <select
                id="pilihTagihan"
                value={idTagihan}
                onChange={e => setIdTagihan(e.target.value)}
                required
              >
                <option value="">Pilih tagihan penghuni</option>

                {tagihan.map(item => (
                  <option
                    key={item.id_tagihan}
                    value={item.id_tagihan}
                  >
                    {cariPenghuniTagihan(item)} — {item.periode} — {formatRupiah(item.sisa_tagihan)}
                  </option>
                ))}
              </select>

              {daftarTagihan.length === 0 && (
                <p className="modal-hint">
                  Tidak ada tagihan dengan sisa pembayaran.
                  Pastikan data tagihan tersedia.
                </p>
              )}

              {!botAktif && (
                <p className="modal-hint modal-warning">
                  Bot belum terverifikasi aktif. Pengiriman belum dapat dilakukan.
                </p>
              )}

              <div className="notifikasi-modal-actions">
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setModalKirim(false)}
                  disabled={mengirim}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="btn-modal-submit"
                  disabled={
                    mengirim ||
                    !botAktif ||
                    !idTagihan ||
                    daftarTagihan.length === 0
                  }
                >
                  {mengirim ? 'Mengirim...' : 'Kirim Pesan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </section>
  )
}

export default NotifikasiTelegram
