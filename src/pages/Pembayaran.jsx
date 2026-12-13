
import { useEffect, useMemo, useState } from 'react'
import '../styles/Pembayaran.css'
import { apiRequest } from '../services/api'

// ==========================================
// FORMAT RUPIAH
// ==========================================

function parseNominal(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0
  }

  if (value === null || value === undefined || value === '') {
    return 0
  }

  return Number(String(value).replace(/[^\d-]/g, '')) || 0
}

const rupiah = (angka) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(parseNominal(angka))

// ==========================================
// FORMAT PERIODE
// ==========================================

function formatPeriode(value) {
  if (!value) return '-'

  const teks = String(value).trim()
  const cocok = teks.match(/^(\d{4})-(\d{2})/)

  if (!cocok) return teks

  const tahun = Number(cocok[1])
  const bulan = Number(cocok[2])

  const namaBulan = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember'
  ]

  if (bulan < 1 || bulan > 12) return teks

  return `${namaBulan[bulan - 1]} ${tahun}`
}

// ==========================================
// TANGGAL HARI INI
// ==========================================

function tanggalHariIni() {
  const sekarang = new Date()
  const tahun = sekarang.getFullYear()
  const bulan = String(sekarang.getMonth() + 1).padStart(2, '0')
  const hari = String(sekarang.getDate()).padStart(2, '0')

  return `${tahun}-${bulan}-${hari}`
}

// ==========================================
// FORMAT TANGGAL
// ==========================================

function formatTanggal(value) {
  if (!value) return '-'

  if (value instanceof Date && !isNaN(value.getTime())) {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(value)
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
// MENGAMBIL PEMBAYARAN TERAKHIR
// ==========================================

function tanggalKeAngka(value) {
  if (!value) return 0

  const teks = String(value).trim()

  const iso = teks.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}):(\d{2}))?/
  )

  if (iso) {
    return new Date(
      Number(iso[1]),
      Number(iso[2]) - 1,
      Number(iso[3]),
      Number(iso[4] || 0),
      Number(iso[5] || 0),
      Number(iso[6] || 0)
    ).getTime()
  }

  const tanggal = new Date(value)
  return isNaN(tanggal.getTime()) ? 0 : tanggal.getTime()
}

function pembayaranTerakhir(riwayat) {
  if (!Array.isArray(riwayat) || riwayat.length === 0) {
    return null
  }

  return [...riwayat].sort((a, b) =>
    tanggalKeAngka(b.tanggal_bayar) -
    tanggalKeAngka(a.tanggal_bayar)
  )[0]
}

// ==========================================
// KOMPONEN PEMBAYARAN
// ==========================================

function Pembayaran({ tokenAdmin }) {
  const [tagihan, setTagihan] = useState([])
  const [pembayaran, setPembayaran] = useState([])
  const [sewa, setSewa] = useState([])
  const [penghuni, setPenghuni] = useState([])
  const [kamar, setKamar] = useState([])

  const [loading, setLoading] = useState(true)
  const [menyimpan, setMenyimpan] = useState(false)
  const [error, setError] = useState('')

  const [pencarian, setPencarian] = useState('')
  const [filterStatus, setFilterStatus] = useState('Semua Status')
  const [filterPeriode, setFilterPeriode] = useState('Semua Periode')

  const [modalTerbuka, setModalTerbuka] = useState(false)

  const [form, setForm] = useState({
    id_tagihan: '',
    tanggal_bayar: tanggalHariIni(),
    jumlah_bayar: '',
    metode_pembayaran: 'Transfer Bank',
    keterangan: ''
  })

  // ==========================================
  // MEMUAT DATA
  // ==========================================

  async function muatData() {
    try {
      setLoading(true)
      setError('')

      const hasil = await Promise.all([
        apiRequest('getAllTagihan', {}, tokenAdmin),
        apiRequest('getAllPembayaran', {}, tokenAdmin),
        apiRequest('getAllSewa', {}, tokenAdmin),
        apiRequest('getAllPenghuni', {}, tokenAdmin),
        apiRequest('getAllKamar', {}, tokenAdmin)
      ])

      setTagihan(Array.isArray(hasil[0]) ? hasil[0] : [])
      setPembayaran(Array.isArray(hasil[1]) ? hasil[1] : [])
      setSewa(Array.isArray(hasil[2]) ? hasil[2] : [])
      setPenghuni(Array.isArray(hasil[3]) ? hasil[3] : [])
      setKamar(Array.isArray(hasil[4]) ? hasil[4] : [])

    } catch (err) {
      setError(err.message || 'Gagal mengambil data pembayaran.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    muatData()
  }, [])

  // ==========================================
  // MENGGABUNGKAN DATA
  // ==========================================

  const dataGabungan = useMemo(() => {
    return tagihan.map(item => {
      const dataSewa = sewa.find(
        s => String(s.id_sewa) === String(item.id_sewa)
      )

      const dataPenghuni = penghuni.find(
        p => String(p.id_penghuni) === String(dataSewa?.id_penghuni)
      )

      const dataKamar = kamar.find(
        k => String(k.id_kamar) === String(dataSewa?.id_kamar)
      )

      const riwayat = pembayaran.filter(
        p => String(p.id_tagihan) === String(item.id_tagihan)
      )

      const transaksiTerakhir = pembayaranTerakhir(riwayat)

      return {
        ...item,
        nama_penghuni: dataPenghuni?.nama_penghuni || '-',
        nomor_kamar: dataKamar?.nomor_kamar || '-',
        riwayat_pembayaran: riwayat,
        tanggal_bayar_terakhir: transaksiTerakhir?.tanggal_bayar || '',
        metode_bayar_terakhir: transaksiTerakhir?.metode_pembayaran || '-'
      }
    })
  }, [tagihan, pembayaran, sewa, penghuni, kamar])

  // ==========================================
  // FILTER PERIODE
  // ==========================================

  const periodeTersedia = useMemo(() => {
    const periode = tagihan.map(item => {
      const teks = String(item.periode || '')
      const cocok = teks.match(/^(\d{4})-(\d{2})/)

      return cocok ? `${cocok[1]}-${cocok[2]}` : teks
    }).filter(Boolean)

    return [...new Set(periode)]
  }, [tagihan])

  // ==========================================
  // PENCARIAN DAN FILTER
  // ==========================================

  const dataTampil = useMemo(() => {
    const kata = pencarian.toLowerCase()

    return dataGabungan.filter(item => {
      const cocokCari =
        String(item.nama_penghuni).toLowerCase().includes(kata) ||
        String(item.nomor_kamar).toLowerCase().includes(kata) ||
        String(item.id_tagihan).toLowerCase().includes(kata)

      const cocokStatus =
        filterStatus === 'Semua Status' ||
        String(item.status_tagihan).toLowerCase() === filterStatus.toLowerCase()

      const periodeItem = String(item.periode || '').slice(0, 7)

      const cocokPeriode =
        filterPeriode === 'Semua Periode' ||
        periodeItem === filterPeriode

      return cocokCari && cocokStatus && cocokPeriode
    })
  }, [dataGabungan, pencarian, filterStatus, filterPeriode])

  // ==========================================
  // STATISTIK
  // ==========================================

  const totalPemasukan = tagihan.reduce(
    (total, item) => total + parseNominal(item.total_dibayar),
    0
  )

  const jumlahLunas = tagihan.filter(
    item => String(item.status_tagihan).toLowerCase() === 'lunas'
  ).length

  const jumlahBelumLunas = tagihan.filter(
    item => String(item.status_tagihan).toLowerCase() !== 'lunas'
  ).length

  const totalTunggakan = tagihan.reduce(
    (total, item) => total + parseNominal(item.sisa_tagihan),
    0
  )

  // ==========================================
  // TAGIHAN TERPILIH
  // ==========================================

  const tagihanTerpilih = tagihan.find(
    item => String(item.id_tagihan) === String(form.id_tagihan)
  )

  // ==========================================
  // MENGUBAH FORM
  // ==========================================

  function ubahForm(e) {
    const { name, value } = e.target

    setForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  // ==========================================
  // MEMBUKA MODAL
  // ==========================================

  function bukaModal() {
    setForm({
      id_tagihan: '',
      tanggal_bayar: tanggalHariIni(),
      jumlah_bayar: '',
      metode_pembayaran: 'Transfer Bank',
      keterangan: ''
    })

    setError('')
    setModalTerbuka(true)
  }

  // ==========================================
  // MEMILIH TAGIHAN UNTUK DIBAYAR
  // ==========================================

  function bukaModalTagihan(item) {
    setForm({
      id_tagihan: item.id_tagihan,
      tanggal_bayar: tanggalHariIni(),
      jumlah_bayar: String(parseNominal(item.sisa_tagihan)),
      metode_pembayaran: 'Transfer Bank',
      keterangan: ''
    })

    setError('')
    setModalTerbuka(true)
  }

  // ==========================================
  // MENYIMPAN PEMBAYARAN
  // ==========================================

  async function simpanPembayaran(e) {
    e.preventDefault()
    setError('')

    if (!form.id_tagihan) {
      setError('Silakan pilih tagihan terlebih dahulu.')
      return
    }

    const nominal = parseNominal(form.jumlah_bayar)
    const sisa = parseNominal(tagihanTerpilih?.sisa_tagihan)

    if (!Number.isFinite(nominal) || nominal <= 0) {
      setError('Nominal pembayaran harus lebih dari nol.')
      return
    }

    if (nominal > sisa) {
      setError('Nominal pembayaran tidak boleh melebihi sisa tagihan.')
      return
    }

    if (!form.tanggal_bayar) {
      setError('Tanggal pembayaran wajib diisi.')
      return
    }

    if (!form.metode_pembayaran) {
      setError('Metode pembayaran wajib dipilih.')
      return
    }

    try {
      setMenyimpan(true)

      await apiRequest(
        'tambahPembayaran',
        {
          id_tagihan: form.id_tagihan,
          tanggal_bayar: form.tanggal_bayar,
          jumlah_bayar: nominal,
          metode_pembayaran: form.metode_pembayaran,
          keterangan: form.keterangan
        },
        tokenAdmin
      )

      setModalTerbuka(false)

      setForm({
        id_tagihan: '',
        tanggal_bayar: tanggalHariIni(),
        jumlah_bayar: '',
        metode_pembayaran: 'Transfer Bank',
        keterangan: ''
      })

      await muatData()

      alert('Pembayaran berhasil dicatat.')

    } catch (err) {
      setError(err.message || 'Gagal menyimpan pembayaran.')
    } finally {
      setMenyimpan(false)
    }
  }

  // ==========================================
  // TAMPILAN HALAMAN
  // ==========================================

  return (
    <div className="pembayaran-container">

      {/* HEADER */}

      <div className="pembayaran-header">
        <div>
          <h2>Pembayaran</h2>
          <p>Catat pembayaran sewa dan pantau tunggakan penghuni.</p>
        </div>

        <button
          className="btn-tambah-pembayaran"
          onClick={bukaModal}
        >
          + Catat Pembayaran
        </button>
      </div>

      {/* ERROR */}

      {error && !modalTerbuka && (
        <div className="pembayaran-alert">
          {error}
        </div>
      )}

      {/* STATISTIK */}

      <div className="pembayaran-statistik">

        <div className="pembayaran-stat-card">
          <span>Total Pemasukan</span>
          <strong>{rupiah(totalPemasukan)}</strong>
          <small>Seluruh transaksi tercatat</small>
        </div>

        <div className="pembayaran-stat-card">
          <span>Tagihan Lunas</span>
          <strong>{jumlahLunas}</strong>
          <small>Tagihan sudah dibayar penuh</small>
        </div>

        <div className="pembayaran-stat-card">
          <span>Belum Lunas</span>
          <strong>{jumlahBelumLunas}</strong>
          <small>Tagihan masih memiliki sisa</small>
        </div>

        <div className="pembayaran-stat-card">
          <span>Total Tunggakan</span>
          <strong>{rupiah(totalTunggakan)}</strong>
          <small>Sisa pembayaran penghuni</small>
        </div>

      </div>

      {/* DAFTAR TAGIHAN */}

      <section className="pembayaran-content">

        <div className="pembayaran-filter">
          <div>
            <h3>Daftar Tagihan</h3>
            <p>Informasi tagihan dan riwayat pembayaran penghuni.</p>
          </div>

          <div className="pembayaran-filter-controls">

            <input
              type="text"
              placeholder="Cari nama, kamar, atau ID..."
              value={pencarian}
              onChange={e => setPencarian(e.target.value)}
            />

            <select
              value={filterPeriode}
              onChange={e => setFilterPeriode(e.target.value)}
            >
              <option value="Semua Periode">Semua Periode</option>

              {periodeTersedia.map(periode => (
                <option key={periode} value={periode}>
                  {formatPeriode(periode)}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
            >
              <option>Semua Status</option>
              <option>Belum Bayar</option>
              <option>Sebagian</option>
              <option>Terlambat</option>
              <option>Lunas</option>
            </select>

          </div>
        </div>

        {/* TABEL */}

        <div className="pembayaran-table-wrapper">

          <table className="pembayaran-table">

            <thead>
              <tr>
                <th>ID Tagihan</th>
                <th>Penghuni</th>
                <th>Kamar</th>
                <th>Periode</th>
                <th>Tagihan</th>
                <th>Dibayar</th>
                <th>Tanggal Bayar</th>
                <th>Metode</th>
                <th>Sisa</th>
                <th>Jatuh Tempo</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="12" className="pembayaran-kosong">
                    Memuat data pembayaran...
                  </td>
                </tr>

              ) : dataTampil.length > 0 ? (

                dataTampil.map(item => (
                  <tr key={item.id_tagihan}>

                    <td>{item.id_tagihan}</td>

                    <td>{item.nama_penghuni}</td>

                    <td>
                      {item.nomor_kamar === '-'
                        ? '-'
                        : `Kamar ${String(item.nomor_kamar)
                            .replace(/^Kamar\s*/i, '')
                            .padStart(2, '0')}`}
                    </td>

                    <td>{formatPeriode(item.periode)}</td>

                    <td>{rupiah(item.jumlah_tagihan)}</td>

                    <td className="pembayaran-nominal">
                      {rupiah(item.total_dibayar)}
                    </td>

                    <td>
                      {item.tanggal_bayar_terakhir
                        ? formatTanggal(item.tanggal_bayar_terakhir)
                        : '-'}
                    </td>

                    <td>{item.metode_bayar_terakhir}</td>

                    <td>{rupiah(item.sisa_tagihan)}</td>

                    <td>{formatTanggal(item.tanggal_jatuh_tempo)}</td>

                    <td>
                      <span
                        className={`pembayaran-status status-${String(item.status_tagihan)
                          .toLowerCase()
                          .replace(/\s+/g, '-')}`}
                      >
                        {item.status_tagihan}
                      </span>
                    </td>

                    <td>
                      {parseNominal(item.sisa_tagihan) > 0 ? (
                        <button
                          className="btn-bayar"
                          onClick={() => bukaModalTagihan(item)}
                        >
                          Bayar
                        </button>
                      ) : (
                        <span className="pembayaran-selesai">
                          Lunas
                        </span>
                      )}
                    </td>

                  </tr>
                ))

              ) : (

                <tr>
                  <td colSpan="12" className="pembayaran-kosong">
                    Belum ada data tagihan.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

      </section>

      {/* MODAL CATAT PEMBAYARAN */}

      {modalTerbuka && (

        <div className="pembayaran-modal-overlay">

          <div className="pembayaran-modal">

            <div className="pembayaran-modal-header">

              <div>
                <h3>Catat Pembayaran Baru</h3>
                <p>Masukkan informasi pembayaran tagihan sewa.</p>
              </div>

              <button
                type="button"
                className="pembayaran-tutup"
                onClick={() => setModalTerbuka(false)}
                disabled={menyimpan}
              >
                ×
              </button>

            </div>

            <form onSubmit={simpanPembayaran}>

              {/* PILIH TAGIHAN */}

              <div className="pembayaran-form-group">

                <label>Pilih Tagihan</label>

                <select
                  name="id_tagihan"
                  value={form.id_tagihan}
                  onChange={ubahForm}
                  required
                >

                  <option value="">
                    Pilih tagihan penghuni
                  </option>

                  {tagihan
                    .filter(item => parseNominal(item.sisa_tagihan) > 0)
                    .map(item => {

                      const data = dataGabungan.find(
                        x => x.id_tagihan === item.id_tagihan
                      )

                      return (
                        <option
                          key={item.id_tagihan}
                          value={item.id_tagihan}
                        >
                          {data?.nama_penghuni || item.id_tagihan}
                          {' - '}
                          {formatPeriode(item.periode)}
                          {' - '}
                          Sisa {rupiah(item.sisa_tagihan)}
                        </option>
                      )
                    })}

                </select>

              </div>

              {/* RINCIAN TAGIHAN */}

              {tagihanTerpilih && (

                <div className="pembayaran-rincian">

                  <div>
                    <span>Total Tagihan</span>
                    <strong>
                      {rupiah(tagihanTerpilih.jumlah_tagihan)}
                    </strong>
                  </div>

                  <div>
                    <span>Sudah Dibayar</span>
                    <strong>
                      {rupiah(tagihanTerpilih.total_dibayar)}
                    </strong>
                  </div>

                  <div>
                    <span>Sisa Tagihan</span>
                    <strong className="sisa-merah">
                      {rupiah(tagihanTerpilih.sisa_tagihan)}
                    </strong>
                  </div>

                </div>

              )}

              {/* FORM PEMBAYARAN */}

              <div className="pembayaran-form-grid">

                <div className="pembayaran-form-group">

                  <label>Tanggal Pembayaran</label>

                  <input
                    type="date"
                    name="tanggal_bayar"
                    value={form.tanggal_bayar}
                    onChange={ubahForm}
                    required
                  />

                </div>

                <div className="pembayaran-form-group">

                  <label>Nominal Pembayaran (Rp)</label>

                  <input
                    type="text"
                    inputMode="numeric"
                    name="jumlah_bayar"
                    value={form.jumlah_bayar}
                    onChange={e => {
                      const nominal = e.target.value.replace(/\D/g, '')

                      setForm(prev => ({
                        ...prev,
                        jumlah_bayar: nominal
                      }))
                    }}
                    placeholder="Masukkan nominal"
                    required
                  />

                  <small>
                    Masukkan angka tanpa titik. Contoh: 750000
                  </small>

                </div>

                <div className="pembayaran-form-group">

                  <label>Metode Pembayaran</label>

                  <select
                    name="metode_pembayaran"
                    value={form.metode_pembayaran}
                    onChange={ubahForm}
                    required
                  >
                    <option>Transfer Bank</option>
                    <option>Tunai</option>
                    <option>QRIS</option>
                    <option>E-Wallet</option>
                  </select>

                </div>

                <div className="pembayaran-form-group">

                  <label>Keterangan</label>

                  <input
                    type="text"
                    name="keterangan"
                    value={form.keterangan}
                    onChange={ubahForm}
                    placeholder="Contoh: Transfer BCA"
                  />

                </div>

              </div>

              {/* PESAN ERROR */}

              {error && (
                <div className="pembayaran-alert">
                  {error}
                </div>
              )}

              {/* TOMBOL FORM */}

              <div className="pembayaran-modal-actions">

                <button
                  type="button"
                  className="pembayaran-batal"
                  onClick={() => setModalTerbuka(false)}
                  disabled={menyimpan}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="pembayaran-simpan"
                  disabled={menyimpan}
                >
                  {menyimpan
                    ? 'Menyimpan...'
                    : 'Simpan Pembayaran'}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  )
}

export default Pembayaran
