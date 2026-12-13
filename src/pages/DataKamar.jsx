import { useEffect, useState } from 'react'

import '../styles/DataKamar.css'

import { apiRequest } from '../services/api'

const DAFTAR_FASILITAS = [
  'Kasur Springbed',
  'Lemari',
  'Meja Belajar',
  'AC',
  'Kamar Mandi Dalam',
  'WiFi',
  'Balkon'
]

function DataKamar({ tokenAdmin }) {
  const [daftarKamar, setDaftarKamar] = useState([])
  const [loading, setLoading] = useState(true)
  const [menyimpan, setMenyimpan] = useState(false)
  const [errorAPI, setErrorAPI] = useState('')

  const [formTerbuka, setFormTerbuka] = useState(false)
  const [modeForm, setModeForm] = useState('tambah')
  const [kamarDipilih, setKamarDipilih] = useState(null)

  const [nomorKamar, setNomorKamar] = useState('')
  const [lantai, setLantai] = useState('Lantai 1')
  const [fasilitas, setFasilitas] = useState([])
  const [keterangan, setKeterangan] = useState('')
  const [statusKamar, setStatusKamar] = useState('Kosong')

  const [pesan, setPesan] = useState('')

  const [kataKunci, setKataKunci] = useState('')
  const [filterStatus, setFilterStatus] = useState('Semua Status')

  // FORMAT DATA KAMAR
  function formatDataKamar(data, harga) {
    return data.map((item) => {
      let status = item.status_kamar

      if (status === 'Belum Diisi') {
        status = 'Kosong'
      }

      const nomorAsli = String(item.nomor_kamar ?? '').trim()

      return {
        id: String(item.id_kamar),
        nomor: `Kamar ${nomorAsli.padStart(2, '0')}`,
        lantai: item.lantai || '-',
        fasilitas: item.fasilitas || '-',
        keterangan: item.keterangan || '',
        status: status || 'Kosong',
        harga: harga
      }
    })
  }

  // MENGAMBIL DATA KAMAR DAN PENGATURAN
  async function muatDataKamar() {
    setLoading(true)
    setErrorAPI('')

    try {
      const [hasilKamar, hasilPengaturan] = await Promise.all([
        apiRequest('getAllKamar', {}, tokenAdmin),
        apiRequest('getKonfigurasiKost', {}, tokenAdmin)
      ])

      if (!Array.isArray(hasilKamar)) {
        throw new Error('Format data kamar dari backend tidak valid.')
      }

      const harga = Number(hasilPengaturan?.harga_kos)

      if (!Number.isFinite(harga) || harga <= 0) {
        throw new Error('Harga kos pada Pengaturan tidak valid.')
      }

      setDaftarKamar(formatDataKamar(hasilKamar, harga))
    } catch (error) {
      console.error('Gagal memuat data kamar:', error)
      setErrorAPI(error.message || 'Gagal mengambil data kamar.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (tokenAdmin) {
      muatDataKamar()
    }
  }, [tokenAdmin])

  // STATISTIK KAMAR
  const totalKamar = daftarKamar.length

  const kamarTerisi = daftarKamar.filter(
    (kamar) => kamar.status === 'Terisi'
  ).length

  const kamarKosong = daftarKamar.filter(
    (kamar) => kamar.status === 'Kosong'
  ).length

  const kamarPerbaikan = daftarKamar.filter(
    (kamar) => kamar.status === 'Perawatan'
  ).length

  // PENCARIAN DAN FILTER
  const kamarDitampilkan = daftarKamar.filter((kamar) => {
    const pencarian = kataKunci.toLowerCase().trim()

    const cocokPencarian =
      kamar.nomor.toLowerCase().includes(pencarian) ||
      kamar.id.toLowerCase().includes(pencarian) ||
      kamar.fasilitas.toLowerCase().includes(pencarian) ||
      kamar.lantai.toLowerCase().includes(pencarian)

    const cocokStatus =
      filterStatus === 'Semua Status' ||
      kamar.status === filterStatus

    return cocokPencarian && cocokStatus
  })

  // FORM TAMBAH KAMAR
  function bukaFormTambah() {
    setModeForm('tambah')
    setKamarDipilih(null)
    setNomorKamar('')
    setLantai('Lantai 1')
    setFasilitas([])
    setKeterangan('')
    setStatusKamar('Kosong')
    setPesan('')
    setFormTerbuka(true)
  }

  // FORM EDIT KAMAR
  function bukaFormEdit(kamar) {
    setModeForm('edit')
    setKamarDipilih(kamar)

    const nomor = kamar.nomor.replace(/^Kamar\s*/i, '')

    setNomorKamar(nomor.padStart(2, '0'))
    setLantai(kamar.lantai)

    setFasilitas(
      kamar.fasilitas && kamar.fasilitas !== '-'
        ? kamar.fasilitas.split(',').map((item) => item.trim())
        : []
    )

    setKeterangan(kamar.keterangan || '')
    setStatusKamar(kamar.status || 'Kosong')
    setPesan('')
    setFormTerbuka(true)
  }

  // PILIH DAN BATALKAN PILIHAN FASILITAS
  function toggleFasilitas(namaFasilitas) {
    setFasilitas((prev) =>
      prev.includes(namaFasilitas)
        ? prev.filter((item) => item !== namaFasilitas)
        : [...prev, namaFasilitas]
    )
  }

  // MENUTUP FORM
  function tutupForm() {
    setFormTerbuka(false)
    setPesan('')
    setKamarDipilih(null)
  }

  // SIMPAN TAMBAH DAN EDIT KAMAR
  async function simpanKamar(e) {
    e.preventDefault()

    const nomorInput = nomorKamar
      .trim()
      .replace(/^kamar\s*/i, '')

    if (!nomorInput) {
      setPesan('Nomor kamar wajib diisi.')
      return
    }

    if (!/^\d+$/.test(nomorInput)) {
      setPesan('Nomor kamar harus berupa angka.')
      return
    }

    if (fasilitas.length === 0) {
      setPesan('Pilih minimal satu fasilitas kamar.')
      return
    }

    const nomorBersih = nomorInput.padStart(2, '0')

    const sudahAda = daftarKamar.some(
      (kamar) =>
        kamar.nomor.toLowerCase() ===
          `kamar ${nomorBersih}`.toLowerCase() &&
        kamar.id !== kamarDipilih?.id
    )

    if (sudahAda) {
      setPesan('Nomor kamar tersebut sudah tersedia.')
      return
    }

    setMenyimpan(true)
    setPesan('')

    const data = {
      nomor_kamar: nomorBersih,
      lantai: lantai,
      fasilitas: fasilitas.join(', '),
      keterangan: keterangan.trim()
    }

    try {
      if (modeForm === 'tambah') {
        // Status kamar baru otomatis Kosong dari backend.
        await apiRequest(
          'tambahKamar',
          data,
          tokenAdmin
        )
      } else {
        // Perbarui informasi kamar terlebih dahulu.
        await apiRequest(
          'editKamar',
          {
            id: kamarDipilih.id,
            ...data
          },
          tokenAdmin
        )

        // Status hanya boleh diubah jika kamar tidak sedang Terisi.
        if (
          kamarDipilih.status !== 'Terisi' &&
          statusKamar !== kamarDipilih.status
        ) {
          await apiRequest(
            'updateStatusKamar',
            {
              id: kamarDipilih.id,
              status_kamar: statusKamar
            },
            tokenAdmin
          )
        }
      }

      await muatDataKamar()
      tutupForm()
    } catch (error) {
      setPesan(error.message || 'Gagal menyimpan data kamar.')
    } finally {
      setMenyimpan(false)
    }
  }

  // MELIHAT DETAIL KAMAR
  function lihatDetail(kamar) {
    setKamarDipilih(kamar)
    setModeForm('detail')
  }

  // MENGHAPUS KAMAR
  async function hapusKamar(kamar) {
    if (kamar.status !== 'Kosong') {
      alert('Hanya kamar kosong yang dapat dihapus.')
      return
    }

    const konfirmasi = window.confirm(
      `Apakah kamu yakin ingin menghapus ${kamar.nomor}?`
    )

    if (!konfirmasi) return

    try {
      await apiRequest(
        'hapusKamar',
        { id: kamar.id },
        tokenAdmin
      )

      await muatDataKamar()

      setKamarDipilih(null)
      setModeForm('')

      alert('Kamar berhasil dihapus.')
    } catch (error) {
      alert(error.message || 'Gagal menghapus kamar.')
    }
  }

  // LOADING
  if (loading) {
    return (
      <section className="data-kamar">
        <div className="kamar-loading">
          Sedang mengambil data kamar dari database KOSTARA...
        </div>
      </section>
    )
  }

  return (
    <section className="data-kamar">

      {/* HEADER */}
      <div className="kamar-heading">
        <div>
          <span className="kamar-eyebrow">
            KELOLA DATA KOSTARA
          </span>

          <h1>Data Kamar</h1>

          <p>
            Kelola seluruh kamar beserta fasilitas dan status
            ketersediaannya.
          </p>
        </div>

        <button
          type="button"
          onClick={bukaFormTambah}
          className="tambah-kamar-btn"
        >
          <span>＋</span> Tambah Kamar
        </button>
      </div>

      {/* ERROR BACKEND */}
      {errorAPI && (
        <div className="pesan-backend">
          <span>{errorAPI}</span>

          <button type="button" onClick={muatDataKamar}>
            Coba Lagi
          </button>
        </div>
      )}

      {/* FORM TAMBAH DAN EDIT */}
      {formTerbuka && (
        <div className="form-overlay">
          <div className="form-kamar">
            <div className="form-kamar-heading">
              <div>
                <h2>
                  {modeForm === 'edit' ? 'Edit Kamar' : 'Tambah Kamar'}
                </h2>

                <p>
                  {modeForm === 'edit'
                    ? 'Perbarui informasi kamar.'
                    : 'Masukkan informasi kamar baru.'}
                </p>
              </div>

              <button
                type="button"
                className="tutup-form"
                onClick={tutupForm}
              >
                ×
              </button>
            </div>

            <form onSubmit={simpanKamar}>
              <label>Nomor Kamar *</label>

              <input
                type="text"
                inputMode="numeric"
                placeholder="Contoh: 13"
                value={nomorKamar}
                onChange={(e) => setNomorKamar(e.target.value)}
                required
              />

              <label>Lantai *</label>

              <select
                value={lantai}
                onChange={(e) => setLantai(e.target.value)}
                required
              >
                <option value="Lantai 1">Lantai 1</option>
                <option value="Lantai 2">Lantai 2</option>
              </select>

              {/* STATUS HANYA MUNCUL SAAT EDIT */}
              {modeForm === 'edit' && (
                <>
                  <label>Status Kamar</label>

                  <select
                    value={statusKamar}
                    onChange={(e) => setStatusKamar(e.target.value)}
                    disabled={kamarDipilih?.status === 'Terisi'}
                  >
                    <option value="Kosong">Kosong</option>
                    <option value="Perawatan">Perawatan</option>
                    {kamarDipilih?.status === 'Terisi' && (
                      <option value="Terisi">Terisi</option>
                    )}
                  </select>

                  {kamarDipilih?.status === 'Terisi' && (
                    <small>
                      Status kamar Terisi dikelola otomatis oleh data sewa
                      dan tidak dapat diubah secara manual.
                    </small>
                  )}
                </>
              )}

              <div className="fasilitas-heading">
                <label>Fasilitas Kamar *</label>
                <span>{fasilitas.length} dipilih</span>
              </div>

              <div className="pilihan-fasilitas">
                {DAFTAR_FASILITAS.map((item) => (
                  <label
                    key={item}
                    className={`fasilitas-option ${
                      fasilitas.includes(item) ? 'aktif' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={fasilitas.includes(item)}
                      onChange={() => toggleFasilitas(item)}
                    />

                    <span>
                      {fasilitas.includes(item) ? '✓ ' : '+ '}
                      {item}
                    </span>
                  </label>
                ))}
              </div>

              <label>Keterangan</label>

              <textarea
                placeholder="Masukkan keterangan kamar..."
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                rows="3"
              />

              {pesan && (
                <p className="pesan-form">{pesan}</p>
              )}

              <div className="form-actions">
                <button
                  type="button"
                  className="batal-form"
                  onClick={tutupForm}
                  disabled={menyimpan}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="simpan-form"
                  disabled={menyimpan}
                >
                  {menyimpan
                    ? 'Menyimpan...'
                    : modeForm === 'edit'
                    ? 'Simpan Perubahan'
                    : 'Simpan Kamar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETAIL */}
      {modeForm === 'detail' && kamarDipilih && (
        <div className="form-overlay">
          <div className="form-kamar detail-kamar">
            <div className="form-kamar-heading">
              <div>
                <h2>Detail Kamar</h2>
                <p>Informasi lengkap kamar KOSTARA.</p>
              </div>

              <button
                type="button"
                className="tutup-form"
                onClick={() => {
                  setModeForm('')
                  setKamarDipilih(null)
                }}
              >
                ×
              </button>
            </div>

            <div className="detail-item">
              <span>ID Kamar</span>
              <strong>{kamarDipilih.id}</strong>
            </div>

            <div className="detail-item">
              <span>Nomor Kamar</span>
              <strong>{kamarDipilih.nomor}</strong>
            </div>

            <div className="detail-item">
              <span>Lantai</span>
              <strong>{kamarDipilih.lantai}</strong>
            </div>

            <div className="detail-item">
              <span>Fasilitas</span>

              <div className="detail-fasilitas">
                {kamarDipilih.fasilitas !== '-'
                  ? kamarDipilih.fasilitas.split(',').map((item) => (
                      <span key={item}>{item.trim()}</span>
                    ))
                  : '-'}
              </div>
            </div>

            <div className="detail-item">
              <span>Status</span>
              <strong>{kamarDipilih.status}</strong>
            </div>

            <div className="detail-item">
              <span>Harga Sewa</span>
              <strong>
                Rp{Number(kamarDipilih.harga).toLocaleString('id-ID')}
              </strong>
            </div>

            <div className="detail-item">
              <span>Keterangan</span>
              <strong>{kamarDipilih.keterangan || '-'}</strong>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="batal-form"
                onClick={() => {
                  setModeForm('')
                  setKamarDipilih(null)
                }}
              >
                Tutup
              </button>

              <button
                type="button"
                className="simpan-form"
                onClick={() => bukaFormEdit(kamarDipilih)}
              >
                Edit Kamar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STATISTIK */}
      <div className="kamar-statistik">
        <article className="stat-total">
          <div className="stat-icon">▦</div>
          <div>
            <strong>{totalKamar}</strong>
            <span>Total Kamar</span>
          </div>
        </article>

        <article className="stat-terisi">
          <div className="stat-icon">⌂</div>
          <div>
            <strong>{kamarTerisi}</strong>
            <span>Kamar Terisi</span>
          </div>
        </article>

        <article className="stat-kosong">
          <div className="stat-icon">✓</div>
          <div>
            <strong>{kamarKosong}</strong>
            <span>Kamar Kosong</span>
          </div>
        </article>

        <article className="stat-perbaikan">
          <div className="stat-icon">⚒</div>
          <div>
            <strong>{kamarPerbaikan}</strong>
            <span>Dalam Perawatan</span>
          </div>
        </article>
      </div>

      {/* TABEL KAMAR */}
      <div className="kamar-tabel">
        <div className="kamar-tabel-heading">
          <div>
            <h2>Daftar Kamar</h2>
            <p>Informasi seluruh kamar yang terdaftar di KOSTARA.</p>
          </div>

          <span className="jumlah-kamar">
            {kamarDitampilkan.length} kamar
          </span>
        </div>

        <div className="kamar-filter">
          <input
            type="search"
            placeholder="⌕ Cari nomor kamar atau fasilitas..."
            value={kataKunci}
            onChange={(e) => setKataKunci(e.target.value)}
          />

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="Semua Status">Semua Status</option>
            <option value="Terisi">Terisi</option>
            <option value="Kosong">Kosong</option>
            <option value="Perawatan">Perawatan</option>
          </select>
        </div>

        <div className="tabel-scroll">
          <table>
            <thead>
              <tr>
                <th>Nomor Kamar</th>
                <th>Lantai</th>
                <th>Fasilitas</th>
                <th>Status</th>
                <th>Harga Sewa</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {kamarDitampilkan.length > 0 ? (
                kamarDitampilkan.map((kamar) => (
                  <tr key={kamar.id}>
                    <td>
                      <strong className="nomor-kamar">
                        {kamar.nomor}
                      </strong>
                      <small>ID: {kamar.id}</small>
                    </td>

                    <td>{kamar.lantai}</td>

                    <td>
                      <div className="fasilitas-tabel">
                        {kamar.fasilitas !== '-'
                          ? kamar.fasilitas
                              .split(',')
                              .slice(0, 3)
                              .map((item) => (
                                <span key={item}>{item.trim()}</span>
                              ))
                          : '-'}

                        {kamar.fasilitas !== '-' &&
                          kamar.fasilitas.split(',').length > 3 && (
                            <small>
                              +{kamar.fasilitas.split(',').length - 3}
                            </small>
                          )}
                      </div>
                    </td>

                    <td>
                      <span
                        className={
                          kamar.status === 'Terisi'
                            ? 'status-terisi'
                            : kamar.status === 'Perawatan'
                            ? 'status-perbaikan'
                            : 'status-kosong'
                        }
                      >
                        {kamar.status}
                      </span>
                    </td>

                    <td>
                      <strong>
                        Rp{Number(kamar.harga).toLocaleString('id-ID')}
                      </strong>
                    </td>

                    <td>
                      <div className="aksi-kamar-group">
                        <button
                          type="button"
                          className="aksi-kamar"
                          onClick={() => lihatDetail(kamar)}
                        >
                          Lihat
                        </button>

                        <button
                          type="button"
                          className="aksi-edit"
                          onClick={() => bukaFormEdit(kamar)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="aksi-hapus"
                          disabled={kamar.status !== 'Kosong'}
                          onClick={() => hapusKamar(kamar)}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="kamar-kosong">
                    Tidak ada kamar yang sesuai dengan pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

export default DataKamar