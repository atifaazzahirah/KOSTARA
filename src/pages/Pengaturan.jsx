
import { useState, useEffect } from 'react'
import { apiRequest } from '../services/api'
import '../styles/Pengaturan.css'

// =========================================
// MENU PENGATURAN KOSTARA
// =========================================

const menuPengaturan = [
  { id: 'identitas', icon: '🏢', label: 'Identitas Kos' },
  { id: 'admin', icon: '👤', label: 'Profil Admin' },
  { id: 'keuangan', icon: '💰', label: 'Keuangan' },
  { id: 'keamanan', icon: '🔐', label: 'Keamanan' },
  { id: 'backup', icon: '💾', label: 'Backup Data' },
]

// =========================================
// KOMPONEN PENGATURAN
// =========================================

function Pengaturan({ tokenAdmin, muatDashboard }) {
  // =========================================
  // STATE UTAMA
  // =========================================

  const [menuAktif, setMenuAktif] = useState('identitas')
  const [pesan, setPesan] = useState('')
  const [jenisPesan, setJenisPesan] = useState('success')
  const [loading, setLoading] = useState(true)
  const [menyimpan, setMenyimpan] = useState(false)
  const [backupLoading, setBackupLoading] = useState(false)

  // =========================================
  // STATE IDENTITAS KOS
  // =========================================

  const [identitas, setIdentitas] = useState({
    nama: '',
    alamat: '',
  })

  // =========================================
  // STATE KEUANGAN
  // =========================================

  const [keuangan, setKeuangan] = useState({
    harga: '750000',
    hariPengingat: '3',
  })

  // =========================================
  // STATE PROFIL ADMIN
  // =========================================

  const [profilAdmin, setProfilAdmin] = useState({
    nama: '',
    email: '',
    status: '',
  })

  // =========================================
  // STATE PASSWORD ADMIN
  // =========================================

  const [passwordAdmin, setPasswordAdmin] = useState({
    lama: '',
    baru: '',
    konfirmasi: '',
  })

  // =========================================
  // NOTIFIKASI PESAN
  // =========================================

  const tampilkanPesan = (teks, jenis = 'success') => {
    setPesan(teks)
    setJenisPesan(jenis)
  }

  // =========================================
  // AMBIL PENGATURAN DARI GOOGLE SHEETS
  // =========================================

  const muatPengaturan = async () => {
    try {
      const data = await apiRequest(
        'getKonfigurasiKost',
        {},
        tokenAdmin
      )

      setIdentitas({
        nama: data.nama_kos || '',
        alamat: data.alamat_kos || '',
      })

      setKeuangan({
        harga: String(data.harga_kos ?? 750000),
        hariPengingat: String(data.hari_pengingat ?? 3),
      })
    } catch (error) {
      throw error
    }
  }

  // =========================================
  // AMBIL PROFIL ADMIN
  // =========================================

  const muatProfilAdmin = async () => {
    try {
      const data = await apiRequest(
        'getProfilAdmin',
        {},
        tokenAdmin
      )

      setProfilAdmin({
        nama: data.nama || '',
        email: data.email || '',
        status: data.status || '',
      })
    } catch (error) {
      throw error
    }
  }

  // =========================================
  // MEMUAT DATA AWAL
  // =========================================

  useEffect(() => {
    if (!tokenAdmin) return

    let aktif = true

    const muatDataAwal = async () => {
      setLoading(true)

      try {
        const [hasilPengaturan, hasilProfil] =
          await Promise.allSettled([
            muatPengaturan(),
            muatProfilAdmin(),
          ])

        if (!aktif) return

        if (
          hasilPengaturan.status === 'rejected' &&
          hasilProfil.status === 'rejected'
        ) {
          tampilkanPesan(
            'Gagal memuat data pengaturan dan profil admin.',
            'error'
          )
        } else if (hasilPengaturan.status === 'rejected') {
          tampilkanPesan(
            'Data pengaturan kos gagal dimuat.',
            'error'
          )
        } else if (hasilProfil.status === 'rejected') {
          tampilkanPesan(
            'Data profil admin gagal dimuat.',
            'error'
          )
        }
      } finally {
        if (aktif) {
          setLoading(false)
        }
      }
    }

    muatDataAwal()

    return () => {
      aktif = false
    }
  }, [tokenAdmin])

  // =========================================
  // MEMUAT ULANG DATA SAAT MENU BERUBAH
  // =========================================

  useEffect(() => {
    if (!tokenAdmin) return

    if (
      menuAktif !== 'identitas' &&
      menuAktif !== 'keuangan' &&
      menuAktif !== 'admin'
    ) {
      return
    }

    let aktif = true

    const muatDataMenu = async () => {
      setLoading(true)
      setPesan('')

      try {
        if (menuAktif === 'admin') {
          await muatProfilAdmin()
        } else {
          await muatPengaturan()
        }
      } catch (error) {
        if (aktif) {
          tampilkanPesan(
            error.message || 'Gagal memuat data.',
            'error'
          )
        }
      } finally {
        if (aktif) {
          setLoading(false)
        }
      }
    }

    muatDataMenu()

    return () => {
      aktif = false
    }
  }, [menuAktif, tokenAdmin])

  // =========================================
  // UBAH FORM IDENTITAS
  // =========================================

  const ubahIdentitas = (e) => {
    const { name, value } = e.target

    setIdentitas(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  // =========================================
  // UBAH FORM KEUANGAN
  // =========================================

  const ubahKeuangan = (e) => {
    const { name, value } = e.target

    setKeuangan(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  // =========================================
  // SIMPAN PENGATURAN
  // =========================================

  const simpan = async () => {
    try {
      setMenyimpan(true)
      setPesan('')

      // -------------------------------------
      // SIMPAN PROFIL ADMIN
      // -------------------------------------

      if (menuAktif === 'admin') {
        const nama = profilAdmin.nama.trim()
        const email = profilAdmin.email.trim()

        if (!nama || !email) {
          throw new Error(
            'Nama dan email wajib diisi.'
          )
        }

        await apiRequest(
          'updateProfilAdmin',
          {
            nama,
            email,
          },
          tokenAdmin
        )

        await muatProfilAdmin()

        if (muatDashboard) {
          await muatDashboard()
        }

        tampilkanPesan(
          'Profil admin berhasil diperbarui.'
        )

        return
      }

      // -------------------------------------
      // GANTI PASSWORD ADMIN
      // -------------------------------------

      if (menuAktif === 'keamanan') {
        const {
          lama,
          baru,
          konfirmasi,
        } = passwordAdmin

        if (!lama || !baru || !konfirmasi) {
          throw new Error(
            'Semua kolom password wajib diisi.'
          )
        }

        if (baru.length < 8) {
          throw new Error(
            'Password baru minimal 8 karakter.'
          )
        }

        if (baru !== konfirmasi) {
          throw new Error(
            'Konfirmasi password baru tidak cocok.'
          )
        }

        if (lama === baru) {
          throw new Error(
            'Password baru harus berbeda dari password lama.'
          )
        }

        await apiRequest(
          'ubahPasswordAdmin',
          {
            passwordLama: lama,
            passwordBaru: baru,
          },
          tokenAdmin
        )

        setPasswordAdmin({
          lama: '',
          baru: '',
          konfirmasi: '',
        })

        tampilkanPesan(
          'Password admin berhasil diperbarui.'
        )

        return
      }

      // -------------------------------------
      // SIAPKAN PENGATURAN KOS
      // -------------------------------------

      const daftarPengaturan = []

      if (menuAktif === 'identitas') {
        if (
          !identitas.nama.trim() ||
          !identitas.alamat.trim()
        ) {
          throw new Error(
            'Nama dan alamat kos wajib diisi.'
          )
        }

        daftarPengaturan.push(
          {
            key: 'NAMA_KOS',
            value: identitas.nama.trim(),
          },
          {
            key: 'ALAMAT_KOS',
            value: identitas.alamat.trim(),
          }
        )
      }

      if (menuAktif === 'keuangan') {
        const harga = Number(keuangan.harga)
        const hariPengingat = Number(keuangan.hariPengingat)

        if (
          !Number.isFinite(harga) ||
          harga < 0
        ) {
          throw new Error(
            'Harga sewa tidak valid.'
          )
        }

        if (
          !Number.isInteger(hariPengingat) ||
          hariPengingat < 0
        ) {
          throw new Error(
            'Hari pengingat tidak valid.'
          )
        }

        daftarPengaturan.push(
          {
            key: 'HARGA_KOS',
            value: harga,
          },
          {
            key: 'HARI_PENGINGAT',
            value: hariPengingat,
          }
        )
      }

      if (!daftarPengaturan.length) {
        throw new Error(
          'Bagian ini belum terhubung dengan backend.'
        )
      }

      // -------------------------------------
      // SIMPAN KE GOOGLE SHEETS
      // -------------------------------------

      for (const item of daftarPengaturan) {
        await apiRequest(
          'updatePengaturan',
          {
            key: item.key,
            value: item.value,
          },
          tokenAdmin
        )
      }

      await muatPengaturan()

      if (muatDashboard) {
        await muatDashboard()
      }

      tampilkanPesan(
        'Pengaturan berhasil disimpan.'
      )
    } catch (error) {
      tampilkanPesan(
        error.message || 'Gagal menyimpan pengaturan.',
        'error'
      )
    } finally {
      setMenyimpan(false)
    }
  }

  // =========================================
  // BACKUP DATA KE GOOGLE DRIVE
  // =========================================

  const lakukanBackup = async () => {
    try {
      setBackupLoading(true)
      setPesan('')

      const hasil = await apiRequest(
        'backupData',
        {},
        tokenAdmin
      )

      tampilkanPesan(
        'Backup berhasil disimpan: ' +
        hasil.nama
      )
    } catch (error) {
      tampilkanPesan(
        error.message || 'Backup gagal dilakukan.',
        'error'
      )
    } finally {
      setBackupLoading(false)
    }
  }

  // =========================================
  // MENU AKTIF
  // =========================================

  const menu = menuPengaturan.find(
    item => item.id === menuAktif
  )

  // =========================================
  // KOMPONEN FIELD INPUT
  // =========================================

  const field = (
    label,
    name,
    value,
    onChange,
    placeholder = '',
    type = 'text'
  ) => (
    <div className="pengaturan-field">
      <label>{label}</label>

      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
    </div>
  )

  // =========================================
  // KONTEN MENU PENGATURAN
  // =========================================

  const renderKonten = () => {
    if (loading) {
      return (
        <div className="pengaturan-loading">
          Memuat data pengaturan...
        </div>
      )
    }

    switch (menuAktif) {
      // =====================================
      // IDENTITAS KOS
      // =====================================

      case 'identitas':
        return (
          <>
            <div className="pengaturan-section-title">
              <h3>Identitas Kos</h3>
              <p>
                Kelola nama dan alamat usaha kos Anda.
                Data disimpan di Google Sheets.
              </p>
            </div>

            <div className="pengaturan-grid">
              {field(
                'Nama Kos',
                'nama',
                identitas.nama,
                ubahIdentitas,
                'Masukkan nama kos'
              )}

              {field(
                'Alamat Kos',
                'alamat',
                identitas.alamat,
                ubahIdentitas,
                'Masukkan alamat lengkap'
              )}
            </div>
          </>
        )

      // =====================================
      // PROFIL ADMIN
      // =====================================

      case 'admin':
        return (
          <>
            <div className="pengaturan-section-title">
              <h3>Profil Admin</h3>
              <p>
                Kelola informasi akun administrator KOSTARA.
              </p>
            </div>

            <div className="pengaturan-grid">
              {field(
                'Nama Admin',
                'nama',
                profilAdmin.nama,
                e => setProfilAdmin(prev => ({
                  ...prev,
                  nama: e.target.value,
                })),
                'Masukkan nama admin'
              )}

              {field(
                'Email Admin',
                'email',
                profilAdmin.email,
                e => setProfilAdmin(prev => ({
                  ...prev,
                  email: e.target.value,
                })),
                'Masukkan email admin',
                'email'
              )}
            </div>

            <div className="pengaturan-field">
              <label>Status Akun</label>
              <input
                value={profilAdmin.status}
                disabled
                readOnly
              />
            </div>

            <p className="pengaturan-info">
              Email yang diperbarui juga menjadi email
              yang digunakan untuk login berikutnya.
              Password akun tidak akan berubah.
            </p>
          </>
        )

      // =====================================
      // KEUANGAN
      // =====================================

      case 'keuangan':
        return (
          <>
            <div className="pengaturan-section-title">
              <h3>Pengaturan Keuangan</h3>
              <p>
                Atur harga sewa dan ketentuan pengingat pembayaran.
              </p>
            </div>

            <div className="pengaturan-grid">
              {field(
                'Harga Sewa Bulanan (Rp)',
                'harga',
                keuangan.harga,
                ubahKeuangan,
                'Contoh: 750000',
                'number'
              )}

              {field(
                'Hari Pengingat Sebelum Jatuh Tempo',
                'hariPengingat',
                keuangan.hariPengingat,
                ubahKeuangan,
                'Jumlah hari',
                'number'
              )}
            </div>

            <p className="pengaturan-info">
              Sistem akan mengirim pengingat sebelum jatuh tempo,
              pada tanggal jatuh tempo, dan setiap hari setelah
              jatuh tempo selama tagihan belum lunas.
            </p>
          </>
        )

      // =====================================
      // KEAMANAN
      // =====================================

      case 'keamanan':
        return (
          <>
            <div className="pengaturan-section-title">
              <h3>Ganti Password Admin</h3>
              <p>
                Perbarui password untuk menjaga keamanan
                akun administrator KOSTARA.
              </p>
            </div>

            <div className="pengaturan-grid">
              <div className="pengaturan-field">
                <label>Password Lama</label>

                <input
                  type="password"
                  autoComplete="current-password"
                  placeholder="Masukkan password lama"
                  value={passwordAdmin.lama}
                  onChange={e =>
                    setPasswordAdmin(prev => ({
                      ...prev,
                      lama: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="pengaturan-field">
                <label>Password Baru</label>

                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                  value={passwordAdmin.baru}
                  onChange={e =>
                    setPasswordAdmin(prev => ({
                      ...prev,
                      baru: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="pengaturan-field">
                <label>Konfirmasi Password Baru</label>

                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Ulangi password baru"
                  value={passwordAdmin.konfirmasi}
                  onChange={e =>
                    setPasswordAdmin(prev => ({
                      ...prev,
                      konfirmasi: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <p className="pengaturan-info">
              Gunakan password minimal 8 karakter.
              Jangan bagikan password kepada orang lain.
            </p>
          </>
        )

      // =====================================
      // BACKUP DATA
      // =====================================

      case 'backup':
        return (
          <>
            <div className="pengaturan-section-title">
              <h3>Backup Data KOSTARA</h3>
              <p>
                Cadangkan seluruh database KOSTARA
                agar data tetap aman.
              </p>
            </div>

            <div className="pengaturan-backup-card">
              <div className="pengaturan-backup-icon">
                💾
              </div>

              <div>
                <strong>Database Google Sheets</strong>

                <p>
                  Backup mencakup data USERS, KAMAR,
                  PENGHUNI, SEWA, TAGIHAN, PEMBAYARAN, NOTIFIKASI,
                  RIWAYAT_AKTIVITAS, dan PENGATURAN.
                </p>
              </div>
            </div>

            <div className="pengaturan-backup-actions">
              <button
                className="pengaturan-save"
                onClick={lakukanBackup}
                disabled={backupLoading}
              >
                {backupLoading
                  ? '⏳ Memproses...'
                  : '☁️ Backup Sekarang'}
              </button>
            </div>

            <p className="pengaturan-info">
              Salinan seluruh spreadsheet akan disimpan
              di folder BACKUP_KOSTARA pada Google Drive.
            </p>
          </>
        )

      default:
        return null
    }
  }

  // =========================================
  // TAMPILAN UTAMA
  // =========================================

  return (
    <div className="pengaturan-container">

      {/* HEADER */}

      <div className="pengaturan-header">
        <div>
          <span className="pengaturan-eyebrow">
            SISTEM MANAJEMEN KOS
          </span>

          <h1>Pengaturan</h1>

          <p>
            Atur informasi kos, profil admin, keamanan,
            dan pencadangan database KOSTARA.
          </p>
        </div>
      </div>

      {/* MENU TAB HORIZONTAL */}

      <div className="pengaturan-tabs">
        {menuPengaturan.map(item => (
          <button
            key={item.id}
            className={
              menuAktif === item.id ? 'aktif' : ''
            }
            onClick={() => {
              setMenuAktif(item.id)
              setPesan('')
            }}
          >
            <span>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </div>

      {/* KONTEN DAN PANEL KANAN */}

      <div className="pengaturan-main-grid">

        {/* FORM PENGATURAN */}

        <main className="pengaturan-content">

          <div className="pengaturan-content-header">
            <div>
              <span className="pengaturan-breadcrumb">
                Pengaturan / {menu?.label}
              </span>

              <h2>{menu?.label}</h2>
            </div>
          </div>

          <div className="pengaturan-form">
            {renderKonten()}
          </div>

          {/* PESAN SUKSES / ERROR */}

          {pesan && (
            <div
              className="pengaturan-success"
              style={
                jenisPesan === 'error'
                  ? {
                      background: '#fee2e2',
                      color: '#b91c1c',
                      borderColor: '#fecaca',
                    }
                  : {}
              }
            >
              {jenisPesan === 'success' ? '✓ ' : '⚠ '}
              {pesan}
            </div>
          )}

          {/* TOMBOL SIMPAN */}

          {!loading &&
            [
              'identitas',
              'keuangan',
              'admin',
              'keamanan',
            ].includes(menuAktif) && (
              <div className="pengaturan-footer">
                <button
                  className="pengaturan-save"
                  onClick={simpan}
                  disabled={menyimpan}
                >
                  {menyimpan
                    ? '⏳ Menyimpan...'
                    : '💾 Simpan Perubahan'}
                </button>
              </div>
            )}

        </main>

        {/* PANEL KANAN */}

        <aside className="pengaturan-right">

          {/* PROFIL ADMIN DAN RINGKASAN KOS */}

          <div className="pengaturan-profile-card">

            <div className="pengaturan-avatar">
              {(profilAdmin.nama || 'A')
                .charAt(0)
                .toUpperCase()}
            </div>

            <h3>
              {profilAdmin.nama || 'Admin KOSTARA'}
            </h3>

            <p>
              {profilAdmin.email || 'Administrator'}
            </p>

            <span className="pengaturan-role">
              🛡 Administrator
            </span>

            <div className="pengaturan-profile-details">

              <div>
                <span>Nama Kos</span>
                <strong>
                  {identitas.nama || 'KOSTARA'}
                </strong>
              </div>

              <div>
                <span>Harga Sewa</span>
                <strong>
                  Rp {Number(
                    keuangan.harga || 0
                  ).toLocaleString('id-ID')}
                </strong>
              </div>

            </div>
          </div>

        </aside>

      </div>
    </div>
  )
}

export default Pengaturan
