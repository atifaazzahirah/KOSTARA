
import { useCallback, useEffect, useMemo, useState } from 'react'
import '../styles/DataSewa.css'
import { apiRequest } from '../services/api'

// ==========================================
// FORMAT TANGGAL
// ==========================================

function formatTanggal(value) {
  if (!value) return '-'

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '-'

    const hari = String(value.getDate()).padStart(2, '0')
    const bulan = String(value.getMonth() + 1).padStart(2, '0')
    const tahun = value.getFullYear()

    return `${hari}/${bulan}/${tahun}`
  }

  const teks = String(value).trim()

  const iso = teks.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) {
    return `${iso[3]}/${iso[2]}/${iso[1]}`
  }

  const indonesia = teks.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (indonesia) {
    return `${indonesia[1].padStart(2, '0')}/${indonesia[2].padStart(2, '0')}/${indonesia[3]}`
  }

  return teks
}

// ==========================================
// NORMALISASI DATA API
// ==========================================

function ambilArray(response) {
  let hasil = response

  for (let i = 0; i < 5; i++) {
    if (Array.isArray(hasil)) {
      return hasil
    }

    if (hasil && typeof hasil === 'object') {
      hasil =
        hasil.data ??
        hasil.items ??
        hasil.result ??
        hasil.rows ??
        null
    } else {
      break
    }
  }

  return []
}

function DataSewa({
  tokenAdmin,
  sewa = [],
  muatDashboard
}) {
  // ==========================================
  // STATE
  // ==========================================

  const [dataSewa, setDataSewa] = useState(
    Array.isArray(sewa) ? sewa : []
  )

  const [loading, setLoading] = useState(false)
  const [loadingId, setLoadingId] = useState(null)
  const [pencarian, setPencarian] = useState('')
  const [error, setError] = useState('')

  // ==========================================
  // MEMUAT DATA LANGSUNG DARI BACKEND
  // ==========================================

  const muatDataSewa = useCallback(async () => {
    if (!tokenAdmin) {
      setError('Token admin tidak ditemukan.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await apiRequest(
        'getAllSewa',
        {},
        tokenAdmin
      )

      const hasil = ambilArray(response)

      setDataSewa(hasil)

      console.log('Data sewa terbaru:', hasil)

      return hasil
    } catch (error) {
      console.error('Gagal memuat data sewa:', error)

      setError(
        error.message || 'Gagal memuat data penyewaan.'
      )

      throw error
    } finally {
      setLoading(false)
    }
  }, [tokenAdmin])

  // ==========================================
  // OTOMATIS MEMUAT SAAT HALAMAN DIBUKA
  // ==========================================

  useEffect(() => {
    muatDataSewa().catch(() => {
      // Pesan error ditampilkan melalui state error.
    })
  }, [muatDataSewa])

  // ==========================================
  // PENCARIAN DATA SEWA
  // ==========================================

  const sewaTampil = useMemo(() => {
    const kata = pencarian.toLowerCase().trim()

    return dataSewa.filter(item => {
      const nama = String(
        item.nama_penghuni || ''
      ).toLowerCase()

      const nomor = String(
        item.nomor_kamar || ''
      ).toLowerCase()

      const status = String(
        item.status_sewa || ''
      ).toLowerCase()

      const idSewa = String(
        item.id_sewa || ''
      ).toLowerCase()

      return (
        nama.includes(kata) ||
        nomor.includes(kata) ||
        status.includes(kata) ||
        idSewa.includes(kata)
      )
    })
  }, [dataSewa, pencarian])

  // ==========================================
  // STATISTIK
  // ==========================================

  const aktif = useMemo(() => {
    return dataSewa.filter(item =>
      String(item.status_sewa || '')
        .trim()
        .toLowerCase() === 'aktif'
    ).length
  }, [dataSewa])

  const selesai = useMemo(() => {
    return dataSewa.filter(item =>
      String(item.status_sewa || '')
        .trim()
        .toLowerCase() === 'selesai'
    ).length
  }, [dataSewa])

  // ==========================================
  // MENGAKHIRI SEWA
  // ==========================================

  async function akhiriSewa(item) {
    if (loadingId || loading) return

    const yakin = window.confirm(
      `Apakah kamu yakin ingin mengakhiri masa sewa ${
        item.nama_penghuni || 'penghuni ini'
      } di kamar ${
        item.nomor_kamar || item.id_kamar
      }?\n\nSetelah diakhiri, data sewa akan menjadi selesai dan status kamar akan diperbarui.`
    )

    if (!yakin) return

    try {
      setLoadingId(item.id_sewa)
      setError('')

      await apiRequest(
        'akhiriSewa',
        { id: item.id_sewa },
        tokenAdmin
      )

      // Perbarui data sewa langsung dari backend.
      await muatDataSewa()

      // Perbarui data dashboard jika tersedia.
      if (typeof muatDashboard === 'function') {
        await muatDashboard()

        // Ambil ulang data sewa agar tetap menggunakan
        // data terbaru dari database.
        await muatDataSewa()
      }

      window.alert('Masa sewa berhasil diakhiri.')

    } catch (error) {
      console.error('Gagal mengakhiri sewa:', error)

      window.alert(
        error.message || 'Gagal mengakhiri masa sewa.'
      )
    } finally {
      setLoadingId(null)
    }
  }

  // ==========================================
  // TAMPILAN
  // ==========================================

  return (
    <div className="sewa-container">

      {/* HEADER */}

      <div className="sewa-header">
        <div>
          <h2>Data Sewa</h2>

          <p>
            Pantau masa penyewaan, tanggal masuk, jatuh tempo,
            dan riwayat sewa penghuni.
          </p>
        </div>

        <button
          type="button"
          className="sewa-refresh-btn"
          onClick={() => muatDataSewa().catch(() => {})}
          disabled={loading || Boolean(loadingId)}
        >
          {loading ? 'Memuat Data...' : '↻ Perbarui Data'}
        </button>
      </div>

      {/* PESAN ERROR */}

      {error && (
        <div className="sewa-error">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => muatDataSewa().catch(() => {})}
            disabled={loading}
          >
            Coba lagi
          </button>
        </div>
      )}

      {/* STATUS PEMUATAN */}

      {loading && (
        <div className="sewa-loading">
          Sedang mengambil data terbaru
        </div>
      )}

      {/* STATISTIK */}

      <div className="sewa-statistik">

        <div className="sewa-stat-card">
          <span>Total Data Sewa</span>
          <strong>{dataSewa.length}</strong>
        </div>

        <div className="sewa-stat-card">
          <span>Sewa Aktif</span>
          <strong>{aktif}</strong>
        </div>

        <div className="sewa-stat-card">
          <span>Sewa Selesai</span>
          <strong>{selesai}</strong>
        </div>

      </div>

      {/* DAFTAR SEWA */}

      <div className="sewa-content">

        <div className="sewa-content-header">

          <div>
            <h3>Daftar Penyewaan</h3>

            <p>
              Informasi penghuni dan kamar yang sedang atau
              pernah disewa.
            </p>
          </div>

          <input
            type="text"
            placeholder="Cari nama, ID, atau nomor kamar..."
            value={pencarian}
            onChange={event =>
              setPencarian(event.target.value)
            }
          />

        </div>

        <div className="sewa-table-wrapper">

          <table className="sewa-table">

            <thead>
              <tr>
                <th>No.</th>
                <th>Nama Penghuni</th>
                <th>Kamar</th>
                <th>Tanggal Masuk</th>
                <th>Jatuh Tempo</th>
                <th>Tanggal Keluar</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>

              {sewaTampil.length > 0 ? (

                sewaTampil.map((item, index) => {

                  const status = String(
                    item.status_sewa || ''
                  ).trim().toLowerCase()

                  const sedangDiproses =
                    loadingId === item.id_sewa

                  return (
                    <tr key={item.id_sewa || index}>

                      <td>{index + 1}</td>

                      <td>
                        {item.nama_penghuni || item.id_penghuni}
                      </td>

                      <td>
                        {item.nomor_kamar || item.id_kamar}
                      </td>

                      <td>
                        {formatTanggal(item.tanggal_masuk)}
                      </td>

                      <td>
                        {formatTanggal(item.tanggal_jatuh_tempo)}
                      </td>

                      <td>
                        {formatTanggal(item.tanggal_keluar)}
                      </td>

                      <td>
                        <span
                          className={`sewa-status ${
                            status === 'aktif'
                              ? 'status-aktif'
                              : 'status-selesai'
                          }`}
                        >
                          {item.status_sewa || '-'}
                        </span>
                      </td>

                      <td>
                        {status === 'aktif' ? (

                          <button
                            className="sewa-akhiri-btn"
                            onClick={() => akhiriSewa(item)}
                            disabled={
                              Boolean(loadingId) || loading
                            }
                            type="button"
                          >
                            {sedangDiproses
                              ? 'Memproses...'
                              : 'Akhiri'}
                          </button>

                        ) : (

                          <span className="sewa-tidak-ada">
                            -
                          </span>

                        )}
                      </td>

                    </tr>
                  )
                })

              ) : (

                <tr>
                  <td colSpan="8" className="sewa-kosong">
                    {loading
                      ? 'Sedang memuat data...'
                      : pencarian
                        ? 'Data sewa tidak ditemukan.'
                        : 'Belum ada data penyewaan.'}
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

      </div>

    </div>
  )
}

export default DataSewa
