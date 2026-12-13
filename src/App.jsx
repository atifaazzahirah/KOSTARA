
import { useState } from 'react'

import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom'

import './styles/App.css'
import Dashboard from './pages/Dashboard'
import { apiRequest } from './services/api'

function App() {
  const navigate = useNavigate()
  const location = useLocation()

  const [tokenAdmin, setTokenAdmin] = useState(
    () => sessionStorage.getItem('tokenAdmin') || ''
  )

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pesan, setPesan] = useState('')
  const [loading, setLoading] = useState(false)

  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [passwordBaru, setPasswordBaru] = useState('')
  const [konfirmasiPassword, setKonfirmasiPassword] = useState('')

  // LOGIN ADMIN
  async function handleLogin(e) {
    e.preventDefault()
    setPesan('')
    setLoading(true)

    try {
      const hasil = await apiRequest('loginAdmin', {
        email: email.trim(),
        password,
      })

      if (!hasil || !hasil.token) {
        throw new Error('Token login tidak ditemukan.')
      }

      sessionStorage.setItem('tokenAdmin', hasil.token)
      setTokenAdmin(hasil.token)
      navigate('/admin', { replace: true })

    } catch (error) {
      setPesan(error.message || 'Login gagal. Periksa kembali akun kamu.')
    } finally {
      setLoading(false)
    }
  }

  // KIRIM OTP
  async function handleKirimOtp(e) {
    e.preventDefault()
    setPesan('')
    setLoading(true)

    try {
      const hasil = await apiRequest('kirimOtpLupaPasswordAdmin', {
        email: email.trim(),
      })

      if (!hasil || hasil.otpSent !== true) {
        setPesan('Email tidak terdaftar.')
        return
      }

      setPesan('Kode OTP berhasil dikirim. Silakan periksa email kamu.')
      setOtp('')
      navigate('/verifikasi-otp')

    } catch (error) {
      setPesan(error.message || 'Gagal mengirim OTP.')
    } finally {
      setLoading(false)
    }
  }

  // VERIFIKASI OTP
  async function handleVerifikasiOtp(e) {
    e.preventDefault()
    setPesan('')
    setLoading(true)

    try {
      const hasil = await apiRequest('verifikasiOtpLupaPasswordAdmin', {
        email: email.trim(),
        otp,
      })

      if (!hasil || !hasil.resetToken) {
        throw new Error('Token reset tidak ditemukan.')
      }

      setResetToken(hasil.resetToken)
      setPesan('')
      navigate('/reset-password')

    } catch (error) {
      setPesan(error.message || 'Verifikasi OTP gagal.')
    } finally {
      setLoading(false)
    }
  }

  // RESET PASSWORD
  async function handleResetPassword(e) {
    e.preventDefault()
    setPesan('')

    if (passwordBaru.length < 8) {
      setPesan('Password baru minimal 8 karakter.')
      return
    }

    if (passwordBaru !== konfirmasiPassword) {
      setPesan('Konfirmasi password tidak sama.')
      return
    }

    setLoading(true)

    try {
      await apiRequest('resetPasswordAdminDenganOtp', {
        email: email.trim(),
        resetToken,
        passwordBaru,
      })

      setPassword('')
      setOtp('')
      setPasswordBaru('')
      setKonfirmasiPassword('')
      setResetToken('')
      setPesan('Password berhasil diperbarui. Silakan login kembali.')

      navigate('/login', { replace: true })

    } catch (error) {
      setPesan(error.message || 'Gagal memperbarui password.')
    } finally {
      setLoading(false)
    }
  }

  // LOGOUT ADMIN
  async function handleLogout() {
    try {
      await apiRequest('logoutAdmin', {}, tokenAdmin)
    } catch (error) {
      console.error('Logout backend:', error)
    } finally {
      sessionStorage.removeItem('tokenAdmin')
      setTokenAdmin('')
      setPassword('')
      setPesan('')
      navigate('/login', { replace: true })
    }
  }

  // HALAMAN LOGIN DAN RESET PASSWORD
  function halamanLogin() {
    return (
      <div className="login-page">
        <div className="login-right">
          <div className="login-card">

            <span className="admin-label">
              ADMINISTRATOR KOSTARA
            </span>

            {location.pathname === '/login' && (
              <>
                <div className="login-heading">
                  <h2>Selamat Datang!</h2>
                  <p>
                    Silakan masuk ke sistem manajemen kos KOSTARA.
                  </p>
                </div>

                <form onSubmit={handleLogin}>
                  <label htmlFor="email">Email Administrator</label>
                  <input
                    id="email"
                    type="email"
                    placeholder="Masukkan email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />

                  <label htmlFor="password">Password</label>
                  <input
                    id="password"
                    type="password"
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />

                  {pesan && (
                    <p className="pesan-form">{pesan}</p>
                  )}

                  <button
                    className="login-button"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? 'Memeriksa akun...' : 'Masuk ke Dashboard'}
                  </button>

                  <button
                    className="lupa-password-link"
                    type="button"
                    onClick={() => {
                      setPesan('')
                      navigate('/lupa-password')
                    }}
                  >
                    Lupa Kata Sandi?
                  </button>
                </form>
              </>
            )}

            {location.pathname === '/lupa-password' && (
              <>
                <div className="login-heading">
                  <h2>Lupa Kata Sandi?</h2>
                  <p>
                    Masukkan email administrator untuk menerima kode OTP.
                  </p>
                </div>

                <form onSubmit={handleKirimOtp}>
                  <label htmlFor="email">Email Administrator</label>
                  <input
                    id="email"
                    type="email"
                    placeholder="Masukkan email terdaftar"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />

                  {pesan && (
                    <p className="pesan-form">{pesan}</p>
                  )}

                  <button
                    className="login-button"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? 'Mengirim OTP...' : 'Kirim Kode OTP'}
                  </button>

                  <button
                    className="lupa-password-link"
                    type="button"
                    onClick={() => {
                      setPesan('')
                      navigate('/login')
                    }}
                  >
                    Kembali ke Login
                  </button>
                </form>
              </>
            )}

            {location.pathname === '/verifikasi-otp' && (
              <>
                <div className="login-heading">
                  <h2>Verifikasi OTP</h2>
                  <p>
                    Masukkan kode 6 digit yang dikirim ke email kamu.
                  </p>
                </div>

                <form onSubmit={handleVerifikasiOtp}>
                  <label htmlFor="otp">Kode OTP</label>
                  <input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Masukkan 6 digit OTP"
                    value={otp}
                    onChange={(e) =>
                      setOtp(
                        e.target.value.replace(/\D/g, '').slice(0, 6)
                      )
                    }
                    required
                  />

                  {pesan && (
                    <p className="pesan-form">{pesan}</p>
                  )}

                  <button
                    className="login-button"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? 'Memverifikasi...' : 'Verifikasi OTP'}
                  </button>

                  <button
                    className="lupa-password-link"
                    type="button"
                    onClick={() => {
                      setPesan('')
                      navigate('/lupa-password')
                    }}
                  >
                    Kembali
                  </button>
                </form>
              </>
            )}

            {location.pathname === '/reset-password' && (
              <>
                <div className="login-heading">
                  <h2>Buat Kata Sandi Baru</h2>
                  <p>
                    Masukkan kata sandi baru untuk akun administrator.
                  </p>
                </div>

                <form onSubmit={handleResetPassword}>
                  <label htmlFor="passwordBaru">Password Baru</label>
                  <input
                    id="passwordBaru"
                    type="password"
                    placeholder="Minimal 8 karakter"
                    value={passwordBaru}
                    onChange={(e) => setPasswordBaru(e.target.value)}
                    minLength={8}
                    required
                  />

                  <label htmlFor="konfirmasiPassword">
                    Konfirmasi Password Baru
                  </label>
                  <input
                    id="konfirmasiPassword"
                    type="password"
                    placeholder="Ulangi password baru"
                    value={konfirmasiPassword}
                    onChange={(e) =>
                      setKonfirmasiPassword(e.target.value)
                    }
                    required
                  />

                  {pesan && (
                    <p className="pesan-form">{pesan}</p>
                  )}

                  <button
                    className="login-button"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? 'Memperbarui...' : 'Simpan Password Baru'}
                  </button>
                </form>
              </>
            )}

          </div>

          <p className="right-footer">
            KOSTARA Management System
          </p>
        </div>
      </div>
    )
  }

  // ROUTING ADMIN
  if (tokenAdmin) {
    return (
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Dashboard
              tokenAdmin={tokenAdmin}
              onLogout={handleLogout}
            />
          }
        />
        <Route
          path="*"
          element={<Navigate to="/admin" replace />}
        />
      </Routes>
    )
  }

  // ROUTING LOGIN
  return (
    <Routes>
      <Route path="/login" element={halamanLogin()} />
      <Route path="/lupa-password" element={halamanLogin()} />
      <Route path="/verifikasi-otp" element={halamanLogin()} />
      <Route path="/reset-password" element={halamanLogin()} />
      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />
    </Routes>
  )
}

export default App
