import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api'
import '../styles/penghuni.css'

function tanggalHariIni() {
  const sekarang = new Date()
  const tahun = sekarang.getFullYear()
  const bulan = String(sekarang.getMonth() + 1).padStart(2, '0')
  const hari = String(sekarang.getDate()).padStart(2, '0')
  return `${tahun}-${bulan}-${hari}`
}

// Menghitung jatuh tempo 5 hari setelah tanggal masuk.
function hitungTanggalJatuhTempo(tanggalMasuk) {
  if (!tanggalMasuk) return ''

  const [tahun, bulan, hari] = tanggalMasuk.split('-').map(Number)
  const tanggal = new Date(tahun, bulan - 1, hari)

  tanggal.setDate(tanggal.getDate() + 5)

  const hasilTahun = tanggal.getFullYear()
  const hasilBulan = String(tanggal.getMonth() + 1).padStart(2, '0')
  const hasilHari = String(tanggal.getDate()).padStart(2, '0')

  return `${hasilTahun}-${hasilBulan}-${hasilHari}`
}

function formatTanggal(value) {
  if (!value) return '-'

  const teks = String(value).trim()
  const cocok = teks.match(/^(\d{4})-(\d{2})-(\d{2})$/)

  if (cocok) {
    return `${cocok[3]}/${cocok[2]}/${cocok[1]}`
  }

  const tanggal = new Date(teks)

  if (Number.isNaN(tanggal.getTime())) return '-'

  const hari = String(tanggal.getDate()).padStart(2, '0')
  const bulan = String(tanggal.getMonth() + 1).padStart(2, '0')
  const tahun = tanggal.getFullYear()

  return `${hari}/${bulan}/${tahun}`
}

function ubahKeAngkaTanggal(value) {
  if (!value) return null

  const bagian = String(value).split('-')

  if (bagian.length !== 3) return null

  const [tahun, bulan, hari] = bagian.map(Number)

  if (!tahun || !bulan || !hari) return null

  const tanggal = new Date(Date.UTC(tahun, bulan - 1, hari))

  if (
    tanggal.getUTCFullYear() !== tahun ||
    tanggal.getUTCMonth() !== bulan - 1 ||
    tanggal.getUTCDate() !== hari
  ) {
    return null
  }

  return tanggal.getTime()
}

function statusAktif(status) {
  const nilai = String(status || '').trim().toLowerCase()
  return nilai === 'aktif' || nilai === 'berjalan'
}

function normalisasiUsernameTelegram(value) {
  return String(value || '').trim().replace(/^@/, '')
}

function validasiUsernameTelegram(value) {
  const username = normalisasiUsernameTelegram(value)

  if (!username) return ''

  if (!/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(username)) {
    return 'Username Telegram harus 5–32 karakter dan hanya menggunakan huruf, angka, atau underscore.'
  }

  return ''
}

function cariSewaAktif(idPenghuni, semuaSewa) {
  return semuaSewa.find(item =>
    String(item.id_penghuni) === String(idPenghuni) &&
    statusAktif(item.status_sewa)
  )
}

function cariSewaTerakhir(idPenghuni, semuaSewa) {
  return semuaSewa
    .filter(item =>
      String(item.id_penghuni) === String(idPenghuni)
    )
    .sort((a, b) =>
      String(b.tanggal_masuk || '').localeCompare(
        String(a.tanggal_masuk || '')
      )
    )[0] || null
}

const formAwal = {
  nama_penghuni: '',
  jenis_kelamin: '',
  no_telepon: '',
  alamat: '',
  username_telegram: '',
  id_kamar: '',
  tanggal_masuk: tanggalHariIni(),
  tanggal_jatuh_tempo: '',
  tanggal_keluar: ''
}

export default function Penghuni({ tokenAdmin = '' }) {
  const [penghuni, setPenghuni] = useState([])
  const [sewa, setSewa] = useState([])
  const [kamar, setKamar] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [kataKunci, setKataKunci] = useState('')
  const [filterStatus, setFilterStatus] = useState('Semua')
  const [filterKamar, setFilterKamar] = useState('Semua')
  const [tampilSemua, setTampilSemua] = useState(false)

  const [modalTerbuka, setModalTerbuka] = useState(false)
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false)
  const [sedangMenghapus, setSedangMenghapus] = useState(null)
  const [sedangMenghubungkan, setSedangMenghubungkan] = useState(null)

  const [pesanForm, setPesanForm] = useState('')
  const [idEdit, setIdEdit] = useState(null)
  const [form, setForm] = useState(formAwal)

  // ==========================================
  // MEMUAT DATA
  // ==========================================

  async function muatData() {
    setLoading(true)
    setError('')

    try {
      const hasil = await Promise.all([
        apiRequest('getAllPenghuni', {}, tokenAdmin),
        apiRequest('getAllSewa', {}, tokenAdmin),
        apiRequest('getAllKamar', {}, tokenAdmin)
      ])

      setPenghuni(Array.isArray(hasil[0]) ? hasil[0] : [])
      setSewa(Array.isArray(hasil[1]) ? hasil[1] : [])
      setKamar(Array.isArray(hasil[2]) ? hasil[2] : [])
    } catch (err) {
      setError(err.message || 'Gagal mengambil data penghuni.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    muatData()
  }, [tokenAdmin])

  // ==========================================
  // DATA PENGHUNI + RIWAYAT SEWA
  // ==========================================

  const dataPenghuni = useMemo(() => {
    return penghuni.map(item => {
      const sewaAktif = cariSewaAktif(item.id_penghuni, sewa)
      const sewaTerakhir = cariSewaTerakhir(item.id_penghuni, sewa)
      const sewaTampil = sewaAktif || sewaTerakhir

      const kamarTampil = sewaTampil
        ? kamar.find(
            k => String(k.id_kamar) === String(sewaTampil.id_kamar)
          )
        : null

      return {
        ...item,
        sewaAktif,
        sewaTerakhir,
        sewaTampil,
        nomor_kamar: kamarTampil?.nomor_kamar || ''
      }
    })
  }, [penghuni, sewa, kamar])

  // ==========================================
  // FILTER DAN PENCARIAN
  // ==========================================

  const dataTampil = useMemo(() => {
    return dataPenghuni.filter(item => {
      const kata = kataKunci.toLowerCase()

      const cocokKata =
        String(item.nama_penghuni || '').toLowerCase().includes(kata) ||
        String(item.no_telepon || '').toLowerCase().includes(kata) ||
        String(item.id_penghuni || '').toLowerCase().includes(kata) ||
        String(item.username_telegram || '').toLowerCase().includes(kata)

      const cocokStatus =
        filterStatus === 'Semua' ||
        String(item.status_penghuni || '').toLowerCase() ===
          filterStatus.toLowerCase()

      const cocokKamar =
        filterKamar === 'Semua' ||
        (
          filterKamar === 'Belum disewa' &&
          !item.nomor_kamar
        ) ||
        String(item.nomor_kamar) === filterKamar

      return cocokKata && cocokStatus && cocokKamar
    })
  }, [dataPenghuni, kataKunci, filterStatus, filterKamar])

  // Batasi tabel menjadi 10 baris agar tampilan lebih ringkas.
  const dataTampilTerbatas = useMemo(() => {
    return tampilSemua ? dataTampil : dataTampil.slice(0, 10)
  }, [dataTampil, tampilSemua])

  const totalAktif = dataPenghuni.filter(
    item => statusAktif(item.status_penghuni)
  ).length

  const totalTidakAktif = dataPenghuni.length - totalAktif

  const totalTelegram = dataPenghuni.filter(
    item => String(item.telegram_chat_id || '').trim() !== ''
  ).length

  const kamarTersedia = useMemo(() => {
    return kamar.filter(item => {
      const status = String(item.status_kamar || '')
        .trim()
        .toLowerCase()

      return status === 'kosong' || status === 'belum diisi'
    })
  }, [kamar])

  // ==========================================
  // FORM
  // ==========================================

  function ubahForm(event) {
    const { name, value } = event.target

    setForm(sebelumnya => ({
      ...sebelumnya,
      [name]: value,

      // Jika tanggal masuk berubah, hitung ulang jatuh tempo.
      ...(name === 'tanggal_masuk' && {
        tanggal_jatuh_tempo: hitungTanggalJatuhTempo(value)
      })
    }))

    setPesanForm('')
  }

  function bukaModal() {
    const tanggalMasuk = tanggalHariIni()

    setIdEdit(null)

    setForm({
      ...formAwal,
      tanggal_masuk: tanggalMasuk,
      tanggal_jatuh_tempo: hitungTanggalJatuhTempo(tanggalMasuk)
    })

    setPesanForm('')
    setModalTerbuka(true)
  }

  function bukaModalEdit(item) {
    setIdEdit(item.id_penghuni)

    setForm({
      nama_penghuni: item.nama_penghuni || '',
      jenis_kelamin: item.jenis_kelamin || '',
      no_telepon: String(item.no_telepon || ''),
      alamat: item.alamat || '',
      username_telegram: item.username_telegram || '',

      // Data sewa tidak diedit melalui form penghuni.
      id_kamar: '',
      tanggal_masuk: tanggalHariIni(),
      tanggal_jatuh_tempo: '',
      tanggal_keluar: ''
    })

    setPesanForm('')
    setModalTerbuka(true)
  }

  function tutupModal() {
    if (sedangMenyimpan) return

    setModalTerbuka(false)
    setIdEdit(null)
    setPesanForm('')
  }

  // ==========================================
  // VALIDASI FORM
  // ==========================================

  function validasiForm() {
    if (
      !form.nama_penghuni.trim() ||
      !form.no_telepon.trim()
    ) {
      return 'Nama dan nomor telepon wajib diisi.'
    }

    if (!/^\d{1,15}$/.test(form.no_telepon)) {
      return 'Nomor telepon hanya boleh berisi angka dan maksimal 15 digit.'
    }

    const errorTelegram = validasiUsernameTelegram(
      form.username_telegram
    )

    if (errorTelegram) {
      return errorTelegram
    }

    // Validasi khusus pendaftaran baru.
    if (!idEdit) {
      if (!form.id_kamar) {
        return 'Silakan pilih kamar.'
      }

      if (!form.tanggal_masuk || !form.tanggal_jatuh_tempo) {
        return 'Tanggal masuk dan jatuh tempo wajib diisi.'
      }

      const masuk = ubahKeAngkaTanggal(form.tanggal_masuk)
      const tempo = ubahKeAngkaTanggal(form.tanggal_jatuh_tempo)

      if (masuk === null || tempo === null) {
        return 'Tanggal masuk atau jatuh tempo tidak valid.'
      }

      if (form.tanggal_masuk > tanggalHariIni()) {
        return 'Tanggal masuk tidak boleh melebihi hari ini.'
      }

      if (tempo <= masuk) {
        return 'Tanggal jatuh tempo harus setelah tanggal masuk.'
      }

      // Memastikan jatuh tempo tepat 5 hari setelah tanggal masuk.
      if (
        form.tanggal_jatuh_tempo !==
        hitungTanggalJatuhTempo(form.tanggal_masuk)
      ) {
        return 'Tanggal jatuh tempo harus 5 hari setelah tanggal masuk.'
      }

      if (form.tanggal_keluar) {
        const keluar = ubahKeAngkaTanggal(form.tanggal_keluar)

        if (keluar === null) {
          return 'Tanggal keluar tidak valid.'
        }

        if (keluar <= masuk) {
          return 'Tanggal keluar harus setelah tanggal masuk.'
        }
      }
    }

    return ''
  }

  // ==========================================
  // SIMPAN PENGHUNI DAN SEWA
  // ==========================================

  async function simpanPenghuni(event) {
    event.preventDefault()

    if (sedangMenyimpan) return

    setPesanForm('')

    const pesanValidasi = validasiForm()

    if (pesanValidasi) {
      setPesanForm(pesanValidasi)
      return
    }

    setSedangMenyimpan(true)

    try {
      if (idEdit) {
        // Edit hanya mengubah data identitas penghuni.
        await apiRequest(
          'editPenghuni',
          {
            id: idEdit,
            nama_penghuni: form.nama_penghuni,
            jenis_kelamin: form.jenis_kelamin,
            no_telepon: form.no_telepon,
            alamat: form.alamat,
            username_telegram: normalisasiUsernameTelegram(
              form.username_telegram
            )
          },
          tokenAdmin
        )
      } else {
        // Pendaftaran baru: penghuni dan sewa sekaligus.
        await apiRequest(
          'tambahPenghuniDenganSewa',
          {
            nama_penghuni: form.nama_penghuni,
            jenis_kelamin: form.jenis_kelamin,
            no_telepon: form.no_telepon,
            alamat: form.alamat,
            username_telegram: normalisasiUsernameTelegram(
              form.username_telegram
            ),
            id_kamar: form.id_kamar,
            tanggal_masuk: form.tanggal_masuk,
            tanggal_jatuh_tempo: form.tanggal_jatuh_tempo,
            tanggal_keluar: form.tanggal_keluar || ''
          },
          tokenAdmin
        )
      }

      setModalTerbuka(false)
      setIdEdit(null)

      await muatData()

      window.alert(
        idEdit
          ? 'Data penghuni berhasil diperbarui.'
          : 'Penghuni dan data sewa berhasil didaftarkan.'
      )
    } catch (err) {
      setPesanForm(
        err.message || 'Gagal menyimpan data penghuni.'
      )
    } finally {
      setSedangMenyimpan(false)
    }
  }

  // ==========================================
  // HAPUS PENGHUNI
  // ==========================================

  async function hapusDataPenghuni(item) {
    if (sedangMenghapus) return

    const yakin = window.confirm(
      `Apakah kamu yakin ingin menghapus penghuni ${item.nama_penghuni}?`
    )

    if (!yakin) return

    setSedangMenghapus(item.id_penghuni)
    setError('')

    try {
      await apiRequest(
        'hapusPenghuni',
        { id: item.id_penghuni },
        tokenAdmin
      )

      await muatData()

      window.alert('Data penghuni berhasil dihapus.')
    } catch (err) {
      setError(err.message || 'Gagal menghapus data penghuni.')
    } finally {
      setSedangMenghapus(null)
    }
  }

  // ==========================================
  // HUBUNGKAN TELEGRAM
  // ==========================================

  async function hubungkanTelegram(item) {
    const aktif = statusAktif(item.status_penghuni)

    const sudahTerhubung =
      String(item.telegram_chat_id || '').trim() !== ''

    if (!aktif) {
      window.alert('Penghuni tidak aktif. Akun Telegram tidak dapat dihubungkan.')
      return
    }

    if (sudahTerhubung) {
      window.alert('Akun Telegram penghuni ini sudah terhubung.')
      return
    }

    const username = normalisasiUsernameTelegram(item.username_telegram)

    if (!username) {
      window.alert('Username Telegram penghuni belum diisi.')
      return
    }

    // Buka tab lebih awal agar tidak diblokir browser.
    const tabTelegram = window.open('about:blank', '_blank')

    if (!tabTelegram) {
      window.alert('Izinkan pop-up browser untuk membuka Telegram.')
      return
    }

    setSedangMenghubungkan(item.id_penghuni)

    try {
      const hasil = await apiRequest(
        'buatLinkTelegramPenghuni',
        { id_penghuni: item.id_penghuni },
        tokenAdmin
      )

      const linkBot = hasil?.link

      if (!linkBot) {
        throw new Error('Tautan penghubung Telegram tidak diterima dari server.')
      }

      const pesan =
        `Halo ${item.nama_penghuni} 👋\n\n` +
        `Silakan hubungkan akun Telegram kamu dengan sistem KOSTARA ` +
        `melalui tautan berikut:\n\n${linkBot}\n\n` +
        `Tekan Start pada bot agar kamu bisa menerima notifikasi ` +
        `tagihan dan pembayaran kos. Terima kasih.`

      const urlTelegram =
        `https://t.me/${username}?text=${encodeURIComponent(pesan)}`

      tabTelegram.location.replace(urlTelegram)
    } catch (err) {
      tabTelegram.close()
      window.alert(err.message || 'Gagal membuat tautan penghubung Telegram.')
    } finally {
      setSedangMenghubungkan(null)
    }
  }

  // ==========================================
  // TAMPILAN
  // ==========================================

  return (
    <div className="penghuni-page">
      <div className="penghuni-heading">
        <div>
          <h2>Data Penghuni</h2>
          <p>
            Kelola identitas penghuni dan penyewaan kamar dalam satu proses.
          </p>
        </div>

        <button
          type="button"
          className="btn-tambah-penghuni"
          onClick={bukaModal}
          disabled={loading}
        >
          + Daftarkan Penghuni
        </button>
      </div>

      {error && (
        <div className="penghuni-error">
          {error}
          <button type="button" onClick={muatData}>
            Coba lagi
          </button>
        </div>
      )}

      <div className="penghuni-statistik">
        <div className="penghuni-stat-card">
          <span>Total Penghuni</span>
          <strong>{penghuni.length}</strong>
          <small>Seluruh penghuni terdaftar</small>
        </div>

        <div className="penghuni-stat-card">
          <span>Penghuni Aktif</span>
          <strong>{totalAktif}</strong>
          <small>Berstatus aktif</small>
        </div>

        <div className="penghuni-stat-card">
          <span>Tidak Aktif</span>
          <strong>{totalTidakAktif}</strong>
          <small>Selain status aktif</small>
        </div>

        <div className="penghuni-stat-card">
          <span>Terhubung Telegram</span>
          <strong>{totalTelegram}</strong>
          <small>Memiliki Telegram Chat ID</small>
        </div>
      </div>

      <div className="penghuni-panel">
        <div className="penghuni-toolbar">
          <input
            type="text"
            placeholder="Cari nama, ID, atau nomor telepon..."
            value={kataKunci}
            onChange={event => setKataKunci(event.target.value)}
          />

          <select
            value={filterKamar}
            onChange={event => setFilterKamar(event.target.value)}
          >
            <option value="Semua">Semua Kamar</option>
            <option value="Belum disewa">Belum disewa</option>

            {kamar.map(item => (
              <option
                key={item.id_kamar}
                value={String(item.nomor_kamar)}
              >
                Kamar {item.nomor_kamar}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={event => setFilterStatus(event.target.value)}
          >
            <option value="Semua">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Tidak Aktif">Tidak Aktif</option>
          </select>
        </div>

        <div className="penghuni-tabel-wrapper">
          <table className="penghuni-tabel">
            <thead>
              <tr>
                <th>ID Penghuni</th>
                <th>Nama</th>
                <th>Kontak</th>
                <th>Kamar</th>
                <th>Tanggal Masuk</th>
                <th>Username</th>
                <th>Telegram</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="penghuni-kosong">
                    Memuat data penghuni...
                  </td>
                </tr>
              ) : dataTampil.length === 0 ? (
                <tr>
                  <td colSpan="9" className="penghuni-kosong">
                    Belum ada data penghuni yang sesuai.
                  </td>
                </tr>
              ) : (
                dataTampilTerbatas.map(item => (
                  <tr key={item.id_penghuni}>
                    <td>{item.id_penghuni}</td>

                    <td>
                      <strong>{item.nama_penghuni}</strong>
                    </td>

                    <td>{item.no_telepon}</td>

                    <td>
                      {item.nomor_kamar
                        ? `Kamar ${item.nomor_kamar}`
                        : 'Belum disewa'}
                    </td>

                    <td>
                      {formatTanggal(item.sewaTampil?.tanggal_masuk)}
                    </td>

                    <td>
                      {item.username_telegram
                        ? `@${normalisasiUsernameTelegram(item.username_telegram)}`
                        : '-'}
                    </td>

                    <td>
                      {String(item.telegram_chat_id || '').trim() ? (
                        <span className="telegram-terhubung">
                          Terhubung
                        </span>
                      ) : (
                        <span className="telegram-belum">
                          Belum terhubung
                        </span>
                      )}
                    </td>

                    <td>
                      <span
                        className={
                          statusAktif(item.status_penghuni)
                            ? 'status-penghuni aktif'
                            : 'status-penghuni tidak-aktif'
                        }
                      >
                        {item.status_penghuni || 'Belum diatur'}
                      </span>
                    </td>

                    <td>
                      <div className="aksi-penghuni">
                        <button
                          type="button"
                          className="btn-hubungkan-telegram"
                          onClick={() => hubungkanTelegram(item)}
                          disabled={
                            !statusAktif(item.status_penghuni) ||
                            Boolean(String(item.telegram_chat_id || '').trim()) ||
                            !item.username_telegram ||
                            Boolean(sedangMenghubungkan) ||
                            Boolean(sedangMenghapus)
                          }
                          title={
                            !statusAktif(item.status_penghuni)
                              ? 'Penghuni tidak aktif'
                              : String(item.telegram_chat_id || '').trim()
                                ? 'Telegram sudah terhubung'
                                : 'Hubungkan akun Telegram'
                          }
                        >
                          {sedangMenghubungkan === item.id_penghuni
                            ? 'Menyiapkan...'
                            : String(item.telegram_chat_id || '').trim()
                              ? 'Sudah Terhubung'
                              : !statusAktif(item.status_penghuni)
                                ? 'Tidak Aktif'
                                : 'Hubungkan Telegram'}
                        </button>

                        <button
                          type="button"
                          className="btn-edit-penghuni"
                          onClick={() => bukaModalEdit(item)}
                          disabled={Boolean(sedangMenghapus)}
                        >
                          ✎ Edit
                        </button>

                        <button
                          type="button"
                          className="btn-hapus-penghuni"
                          onClick={() => hapusDataPenghuni(item)}
                          disabled={Boolean(sedangMenghapus)}
                        >
                          {sedangMenghapus === item.id_penghuni
                            ? 'Menghapus...'
                            : 'Hapus'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="penghuni-footer">
          <span>
            Menampilkan {Math.min(dataTampilTerbatas.length, dataTampil.length)}
            {' '}dari {dataTampil.length} hasil ({penghuni.length} total penghuni)
          </span>

          <div className="penghuni-footer-actions">
            {dataTampil.length > 10 && (
              <button
                type="button"
                onClick={() => setTampilSemua(sebelumnya => !sebelumnya)}
              >
                {tampilSemua ? 'Tampilkan 10 Saja' : 'Tampilkan Semua'}
              </button>
            )}

            <button
              type="button"
              onClick={muatData}
              disabled={loading || Boolean(sedangMenghapus)}
            >
              ↻ Muat Ulang
            </button>
          </div>
        </div>
      </div>

      {/* MODAL TAMBAH DAN EDIT */}
      {modalTerbuka && (
        <div
          className="penghuni-modal-overlay"
          onClick={tutupModal}
        >
          <div
            className="penghuni-modal"
            onClick={event => event.stopPropagation()}
          >
            <div className="penghuni-modal-heading">
              <div>
                <h3>
                  {idEdit
                    ? 'Edit Data Penghuni'
                    : 'Pendaftaran Penghuni Baru'}
                </h3>

                <p>
                  {idEdit
                    ? 'Perbarui informasi identitas penghuni.'
                    : 'Lengkapi identitas penghuni dan informasi penyewaan kamar.'}
                </p>
              </div>

              <button
                type="button"
                onClick={tutupModal}
                disabled={sedangMenyimpan}
              >
                ✕
              </button>
            </div>

            <form onSubmit={simpanPenghuni}>
              <h4>Informasi Penghuni</h4>

              <label>Nama Lengkap *</label>

              <input
                name="nama_penghuni"
                value={form.nama_penghuni}
                onChange={ubahForm}
                placeholder="Masukkan nama lengkap"
                required
                disabled={sedangMenyimpan}
              />

              <label>Jenis Kelamin</label>

              <select
                name="jenis_kelamin"
                value={form.jenis_kelamin}
                onChange={ubahForm}
                disabled={sedangMenyimpan}
              >
                <option value="">Pilih jenis kelamin</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>

              <label>Nomor Telepon *</label>

              <input
                type="tel"
                inputMode="numeric"
                name="no_telepon"
                value={form.no_telepon}
                onChange={event => {
                  const angka = event.target.value
                    .replace(/\D/g, '')
                    .slice(0, 15)

                  setForm(sebelumnya => ({
                    ...sebelumnya,
                    no_telepon: angka
                  }))

                  setPesanForm('')
                }}
                placeholder="Contoh: 081234567890"
                autoComplete="tel"
                maxLength={15}
                required
                disabled={sedangMenyimpan}
              />

              <label>Alamat</label>

              <textarea
                name="alamat"
                value={form.alamat}
                onChange={ubahForm}
                placeholder="Masukkan alamat penghuni"
                rows="3"
                disabled={sedangMenyimpan}
              />

              <label>Username Telegram</label>

              <input
                type="text"
                name="username_telegram"
                value={form.username_telegram}
                onChange={ubahForm}
                placeholder="Contoh: @username_penghuni"
                disabled={sedangMenyimpan}
              />

              {validasiUsernameTelegram(form.username_telegram) && (
                <div className="penghuni-form-error" role="alert">
                  {validasiUsernameTelegram(form.username_telegram)}
                </div>
              )}

              {!idEdit && (
                <>
                  <hr />

                  <h4>Informasi Penyewaan</h4>

                  <label>Pilih Kamar *</label>

                  <select
                    name="id_kamar"
                    value={form.id_kamar}
                    onChange={ubahForm}
                    required
                    disabled={sedangMenyimpan}
                  >
                    <option value="">Pilih kamar tersedia</option>

                    {kamarTersedia.map(item => (
                      <option
                        key={item.id_kamar}
                        value={item.id_kamar}
                      >
                        Kamar {item.nomor_kamar}
                      </option>
                    ))}
                  </select>

                  {kamarTersedia.length === 0 && (
                    <small>
                      Tidak ada kamar yang tersedia saat ini.
                    </small>
                  )}

                  <label>Tanggal Masuk *</label>

                  <input
                    type="date"
                    name="tanggal_masuk"
                    value={form.tanggal_masuk}
                    max={tanggalHariIni()}
                    onChange={ubahForm}
                    required
                    disabled={sedangMenyimpan}
                  />

                  <label>Tanggal Jatuh Tempo *</label>

                  <input
                    type="date"
                    name="tanggal_jatuh_tempo"
                    value={form.tanggal_jatuh_tempo}
                    readOnly
                    required
                    disabled={sedangMenyimpan}
                  />

                  <small>
                    Jatuh tempo otomatis ditetapkan 5 hari setelah tanggal masuk.
                  </small>

                  <label>Tanggal Keluar (Opsional)</label>

                  <input
                    type="date"
                    name="tanggal_keluar"
                    value={form.tanggal_keluar}
                    onChange={ubahForm}
                    disabled={sedangMenyimpan}
                  />
                </>
              )}

              {pesanForm && (
                <div className="penghuni-form-error" role="alert">
                  {pesanForm}
                </div>
              )}

              <div className="penghuni-modal-actions">
                <button
                  type="button"
                  className="btn-batal-penghuni"
                  onClick={tutupModal}
                  disabled={sedangMenyimpan}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="btn-simpan-penghuni"
                  disabled={
                    sedangMenyimpan ||
                    (!idEdit && kamarTersedia.length === 0)
                  }
                >
                  {sedangMenyimpan
                    ? 'Menyimpan...'
                    : idEdit
                      ? 'Simpan Perubahan'
                      : 'Daftarkan Penghuni'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}