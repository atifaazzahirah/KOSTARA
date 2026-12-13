
import { useEffect, useMemo, useState } from 'react'
import ExcelJS from 'exceljs'
import '../styles/LaporanKeuangan.css'
import { apiRequest } from '../services/api'

// FORMAT RUPIAH
const rupiah = (angka) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0)

// KONVERSI NOMINAL
const nominal = (value) => {
  if (typeof value === 'number') return value
  if (value === null || value === undefined || value === '') return 0
  return Number(String(value).replace(/[^\d-]/g, '')) || 0
}

// MENGAMBIL ARRAY DARI RESPONSE API
const ambilArray = (data) => {
  let hasil = data

  for (let i = 0; i < 5; i++) {
    if (Array.isArray(hasil)) return hasil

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

// FORMAT TANGGAL MENJADI YYYY-MM-DD
const tanggalISO = (value) => {
  if (!value) return ''

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return ''

    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Makassar',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(value)

    const get = (type) =>
      parts.find((part) => part.type === type)?.value

    return `${get('year')}-${get('month')}-${get('day')}`
  }

  const teks = String(value).trim()

  const iso = teks.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`

  const indonesia = teks.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (indonesia) {
    return `${indonesia[3]}-${indonesia[2].padStart(2, '0')}-${indonesia[1].padStart(2, '0')}`
  }

  return ''
}

// FORMAT TANGGAL INDONESIA
const formatTanggal = (value) => {
  const tanggal = tanggalISO(value)
  if (!tanggal) return '-'

  const [tahun, bulan, hari] = tanggal.split('-')
  return `${hari}/${bulan}/${tahun}`
}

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
  'Desember',
]

// FORMAT RUPIAH SINGKAT UNTUK GRAFIK
const rupiahPendek = (angka) => {
  const nilai = Number(angka) || 0

  if (nilai >= 1000000) {
    return `Rp${(nilai / 1000000).toLocaleString('id-ID', {
      maximumFractionDigits: 1,
    })} jt`
  }

  if (nilai >= 1000) {
    return `Rp${(nilai / 1000).toLocaleString('id-ID', {
      maximumFractionDigits: 0,
    })} rb`
  }

  return rupiah(nilai)
}

// PEMERIKSAAN STATUS TAGIHAN
const ambilStatusLunas = (item) => {
  const status = String(item?.status_tagihan || '').toLowerCase()
  const sisaRaw = item?.sisa_tagihan

  const sisa =
    sisaRaw === '' || sisaRaw === null || sisaRaw === undefined
      ? null
      : nominal(sisaRaw)

  return status === 'lunas' || (sisa !== null && sisa <= 0)
}

// MENGAMBIL PERIODE TAGIHAN
const periodeTagihan = (item) => {
  const periode = String(item?.periode || '').trim()
  const cocok = periode.match(/^(\d{4})-(\d{1,2})$/)

  if (cocok) {
    return `${cocok[1]}-${cocok[2].padStart(2, '0')}`
  }

  const tanggal =
    tanggalISO(item?.tanggal_tagihan) ||
    tanggalISO(item?.tanggal_jatuh_tempo)

  return tanggal ? tanggal.slice(0, 7) : ''
}

function LaporanKeuangan({ tokenAdmin }) {
  const sekarang = new Date()

  const bulanSekarang = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
    month: '2-digit',
  }).format(sekarang)

  const tahunSekarang = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
  }).format(sekarang)

  const [bulan, setBulan] = useState(bulanSekarang)
  const [tahun, setTahun] = useState(String(tahunSekarang))

  const [pembayaran, setPembayaran] = useState([])
  const [tagihan, setTagihan] = useState([])
  const [sewa, setSewa] = useState([])
  const [penghuni, setPenghuni] = useState([])
  const [kamar, setKamar] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // MEMUAT DATA DARI GOOGLE APPS SCRIPT
  async function muatLaporan() {
    if (!tokenAdmin) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    try {
      const [
        hasilPembayaran,
        hasilTagihan,
        hasilSewa,
        hasilPenghuni,
        hasilKamar,
      ] = await Promise.all([
        apiRequest('getAllPembayaran', {}, tokenAdmin),
        apiRequest('getAllTagihan', {}, tokenAdmin),
        apiRequest('getAllSewa', {}, tokenAdmin),
        apiRequest('getAllPenghuni', {}, tokenAdmin),
        apiRequest('getAllKamar', {}, tokenAdmin),
      ])

      const dataPembayaran = ambilArray(hasilPembayaran)
      const dataTagihan = ambilArray(hasilTagihan)
      const dataSewa = ambilArray(hasilSewa)
      const dataPenghuni = ambilArray(hasilPenghuni)
      const dataKamar = ambilArray(hasilKamar)

      setPembayaran(dataPembayaran)
      setTagihan(dataTagihan)
      setSewa(dataSewa)
      setPenghuni(dataPenghuni)
      setKamar(dataKamar)

      console.log('Data pembayaran:', dataPembayaran)
      console.log('Data tagihan:', dataTagihan)
    } catch (err) {
      console.error('Gagal memuat laporan KOSTARA:', err)

      setError(
        err.message ||
          'Data laporan gagal dimuat. Periksa koneksi backend.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    muatLaporan()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenAdmin])

  // DAFTAR TAHUN YANG TERSEDIA
  const tahunPilihan = useMemo(() => {
    const daftar = new Set([String(tahunSekarang)])

    pembayaran.forEach((item) => {
      const tanggal = tanggalISO(item.tanggal_bayar)
      if (tanggal) daftar.add(tanggal.slice(0, 4))
    })

    tagihan.forEach((item) => {
      const periode = periodeTagihan(item)
      if (periode) daftar.add(periode.slice(0, 4))
    })

    return [...daftar].sort((a, b) => b.localeCompare(a))
  }, [pembayaran, tagihan, tahunSekarang])

  // MENYUSUN TRANSAKSI PEMASUKAN
  const transaksiSemua = useMemo(() => {
    const daftarSewa = new Map(
      sewa.map((item) => [item.id_sewa, item])
    )

    const daftarPenghuni = new Map(
      penghuni.map((item) => [item.id_penghuni, item])
    )

    const daftarKamar = new Map(
      kamar.map((item) => [item.id_kamar, item])
    )

    const daftarTagihan = new Map(
      tagihan.map((item) => [item.id_tagihan, item])
    )

    const dataMasuk = pembayaran.map((item, index) => {
      const dataTagihan = daftarTagihan.get(item.id_tagihan)
      const dataSewa = daftarSewa.get(dataTagihan?.id_sewa)
      const dataPenghuni = daftarPenghuni.get(dataSewa?.id_penghuni)
      const dataKamar = daftarKamar.get(dataSewa?.id_kamar)

      return {
        id: item.id_pembayaran || `BYR-${index}`,
        penghuni: dataPenghuni?.nama_penghuni || '-',
        kamar: dataKamar?.nomor_kamar || '-',
        periode: dataTagihan?.periode || '-',
        tanggal: item.tanggal_bayar,
        jenis: 'Pemasukan',
        metode: item.metode_pembayaran || '-',
        keterangan: item.keterangan || 'Pembayaran tagihan sewa',
        jumlah: nominal(item.jumlah_bayar),
        status: 'Lunas',
      }
    })

    return dataMasuk
  }, [pembayaran, tagihan, sewa, penghuni, kamar])

  // FILTER TRANSAKSI BERDASARKAN BULAN DAN TAHUN
  const transaksi = useMemo(() => {
    return transaksiSemua
      .filter((item) => {
        const tanggal = tanggalISO(item.tanggal)
        if (!tanggal) return false

        const cocokTahun = tanggal.slice(0, 4) === tahun
        const cocokBulan =
          bulan === 'semua' || tanggal.slice(5, 7) === bulan

        return cocokTahun && cocokBulan
      })
      .sort((a, b) =>
        tanggalISO(b.tanggal).localeCompare(tanggalISO(a.tanggal))
      )
  }, [transaksiSemua, bulan, tahun])

  // PERHITUNGAN STATISTIK KEUANGAN
  const statistik = useMemo(() => {
    const pembayaranTahun = pembayaran.filter((item) => {
      const tanggal = tanggalISO(item.tanggal_bayar)
      return tanggal && tanggal.slice(0, 4) === tahun
    })

    const pembayaranBulan = pembayaranTahun.filter((item) => {
      const tanggal = tanggalISO(item.tanggal_bayar)

      return (
        tanggal &&
        (bulan === 'semua' || tanggal.slice(5, 7) === bulan)
      )
    })

    const totalBulan = pembayaranBulan.reduce(
      (total, item) => total + nominal(item.jumlah_bayar),
      0
    )

    const totalTahun = pembayaranTahun.reduce(
      (total, item) => total + nominal(item.jumlah_bayar),
      0
    )

    const tagihanPeriode = tagihan.filter((item) => {
      const periode = periodeTagihan(item)
      if (!periode) return false

      return (
        periode.slice(0, 4) === tahun &&
        (bulan === 'semua' || periode.slice(5, 7) === bulan)
      )
    })

    const sudahBayar = tagihanPeriode.filter(ambilStatusLunas)
    const belumBayar = tagihanPeriode.filter(
      (item) => !ambilStatusLunas(item)
    )

    const sewaMap = new Map(sewa.map((item) => [item.id_sewa, item]))
    const kamarLunas = new Set()
    const kamarBelum = new Set()

    sudahBayar.forEach((item) => {
      const dataSewa = sewaMap.get(item.id_sewa)
      if (dataSewa?.id_kamar) kamarLunas.add(dataSewa.id_kamar)
    })

    belumBayar.forEach((item) => {
      const dataSewa = sewaMap.get(item.id_sewa)
      if (dataSewa?.id_kamar) kamarBelum.add(dataSewa.id_kamar)
    })

    const totalTagihan = tagihanPeriode.reduce(
      (total, item) => total + nominal(item.jumlah_tagihan),
      0
    )

    const terkumpul = tagihanPeriode.reduce(
      (total, item) => total + nominal(item.total_dibayar),
      0
    )

    const tunggakan = tagihanPeriode.reduce(
      (total, item) => total + nominal(item.sisa_tagihan),
      0
    )

    return {
      totalBulan,
      totalTahun,
      kamarLunas: kamarLunas.size,
      kamarBelum: kamarBelum.size,
      totalTagihan,
      terkumpul,
      tunggakan,
    }
  }, [pembayaran, tagihan, sewa, bulan, tahun])

  // DATA GRAFIK PEMASUKAN
  const grafik = useMemo(() => {
    return namaBulan.map((nama, index) => {
      const kodeBulan = String(index + 1).padStart(2, '0')

      const total = pembayaran
        .filter((item) => {
          const tanggal = tanggalISO(item.tanggal_bayar)

          return (
            tanggal &&
            tanggal.slice(0, 4) === tahun &&
            tanggal.slice(5, 7) === kodeBulan
          )
        })
        .reduce((sum, item) => sum + nominal(item.jumlah_bayar), 0)

      return { nama, kodeBulan, total }
    })
  }, [pembayaran, tahun])

  const nilaiGrafikMaksimum = Math.max(
    ...grafik.map((item) => item.total),
    1
  )

  // NOTIFIKASI PEMBAYARAN TERBARU
  const notifikasi = useMemo(() => {
    return pembayaran
      .filter((item) => {
        const tanggal = tanggalISO(item.tanggal_bayar)
        if (!tanggal) return false

        return (
          tanggal.slice(0, 4) === tahun &&
          (bulan === 'semua' || tanggal.slice(5, 7) === bulan)
        )
      })
      .slice()
      .sort((a, b) =>
        tanggalISO(b.tanggal_bayar).localeCompare(
          tanggalISO(a.tanggal_bayar)
        )
      )
      .slice(0, 5)
      .map((item) => {
        const dataTagihan = tagihan.find(
          (tagihanItem) =>
            tagihanItem.id_tagihan === item.id_tagihan
        )

        const dataSewa = sewa.find(
          (sewaItem) => sewaItem.id_sewa === dataTagihan?.id_sewa
        )

        const dataPenghuni = penghuni.find(
          (penghuniItem) =>
            penghuniItem.id_penghuni === dataSewa?.id_penghuni
        )

        return {
          nama: dataPenghuni?.nama_penghuni || 'Penghuni',
          jumlah: nominal(item.jumlah_bayar),
          tanggal: item.tanggal_bayar,
        }
      })
  }, [pembayaran, tagihan, sewa, penghuni, bulan, tahun])

  // DAFTAR TAGIHAN YANG BELUM LUNAS
  const transaksiTerlambat = useMemo(() => {
    return tagihan
      .filter((item) => {
        if (ambilStatusLunas(item)) return false

        const periode = periodeTagihan(item)
        if (!periode) return false

        return (
          periode.slice(0, 4) === tahun &&
          (bulan === 'semua' || periode.slice(5, 7) === bulan)
        )
      })
      .sort((a, b) =>
        String(a.tanggal_jatuh_tempo || '').localeCompare(
          String(b.tanggal_jatuh_tempo || '')
        )
      )
      .slice(0, 5)
      .map((item) => {
        const dataSewa = sewa.find(
          (sewaItem) => sewaItem.id_sewa === item.id_sewa
        )

        const dataPenghuni = penghuni.find(
          (penghuniItem) =>
            penghuniItem.id_penghuni === dataSewa?.id_penghuni
        )

        const dataKamar = kamar.find(
          (kamarItem) => kamarItem.id_kamar === dataSewa?.id_kamar
        )

        return {
          nama: dataPenghuni?.nama_penghuni || 'Penghuni',
          kamar: dataKamar?.nomor_kamar || '-',
          sisa: nominal(item.sisa_tagihan),
          tempo: item.tanggal_jatuh_tempo,
        }
      })
  }, [tagihan, sewa, penghuni, kamar, bulan, tahun])

  const labelPeriode =
    bulan === 'semua'
      ? `Semua Bulan ${tahun}`
      : `${namaBulan[Number(bulan) - 1]} ${tahun}`

  // EKSPOR LAPORAN KE EXCEL
  async function eksporExcel() {
    console.log('EKSPOR EXCEL BARU DIJALANKAN')

    if (loading) {
      alert('Mohon tunggu sampai data laporan selesai dimuat.')
      return
    }

    if (error) {
      alert('Data laporan belum berhasil dimuat. Silakan klik Perbarui Data.')
      return
    }

    try {
      const workbook = new ExcelJS.Workbook()

      workbook.creator = 'KOSTARA Management System'
      workbook.subject = 'Laporan Keuangan Kos'
      workbook.title = 'Laporan Keuangan KOSTARA'
      workbook.created = new Date()

      const worksheet = workbook.addWorksheet('Laporan Keuangan', {
        views: [{ state: 'frozen', ySplit: 5, showGridLines: false }],
      })

      worksheet.columns = [
        { header: 'ID Pembayaran', key: 'id', width: 36 },
        { header: 'Penghuni', key: 'penghuni', width: 24 },
        { header: 'Kamar', key: 'kamar', width: 12 },
        { header: 'Periode', key: 'periode', width: 14 },
        { header: 'Tanggal', key: 'tanggal', width: 16 },
        { header: 'Jenis', key: 'jenis', width: 16 },
        { header: 'Metode Pembayaran', key: 'metode', width: 22 },
        { header: 'Keterangan', key: 'keterangan', width: 36 },
        { header: 'Nominal', key: 'nominal', width: 20 },
        { header: 'Status', key: 'status', width: 15 },
      ]

      // JUDUL LAPORAN
      worksheet.mergeCells('A1:J1')

      const judul = worksheet.getCell('A1')
      judul.value = 'LAPORAN KEUANGAN KOSTARA'
      judul.font = {
        name: 'Arial',
        size: 16,
        bold: true,
        color: { argb: 'FFFFFFFF' },
      }
      judul.alignment = {
        horizontal: 'center',
        vertical: 'middle',
      }
      judul.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF15345A' },
      }

      worksheet.getRow(1).height = 34

      // SUBJUDUL
      worksheet.mergeCells('A2:J2')

      const subjudul = worksheet.getCell('A2')
      subjudul.value = `Periode Laporan: ${labelPeriode}`
      subjudul.font = {
        name: 'Arial',
        size: 11,
        italic: true,
        color: { argb: 'FF536B87' },
      }
      subjudul.alignment = { vertical: 'middle' }

      worksheet.getRow(2).height = 24

      // RINGKASAN KEUANGAN
      worksheet.mergeCells('A3:B3')
      worksheet.mergeCells('C3:D3')
      worksheet.mergeCells('E3:F3')
      worksheet.mergeCells('G3:H3')
      worksheet.mergeCells('I3:J3')

      const ringkasan = [
        ['A3', 'Pemasukan', statistik.totalBulan],
        ['C3', 'Total Tagihan', statistik.totalTagihan],
        ['E3', 'Terkumpul', statistik.terkumpul],
        ['G3', 'Tunggakan', statistik.tunggakan],
        ['I3', 'Jumlah Transaksi', transaksi.length],
      ]

      ringkasan.forEach(([cellRef, label, nilai]) => {
        const cell = worksheet.getCell(cellRef)

        cell.value = `${label}: ${
          typeof nilai === 'number' && label !== 'Jumlah Transaksi'
            ? rupiah(nilai)
            : nilai
        }`

        cell.font = {
          name: 'Arial',
          size: 10,
          bold: true,
          color: { argb: 'FF15345A' },
        }

        cell.alignment = {
          vertical: 'middle',
          wrapText: true,
        }

        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFEAF1FA' },
        }
      })

      worksheet.getRow(3).height = 28

      // JUDUL RINCIAN TRANSAKSI
      worksheet.mergeCells('A4:J4')
      worksheet.getCell('A4').value = 'RINCIAN TRANSAKSI'
      worksheet.getCell('A4').font = {
        name: 'Arial',
        size: 11,
        bold: true,
        color: { argb: 'FF15345A' },
      }

      worksheet.getCell('A4').alignment = { vertical: 'middle' }
      worksheet.getRow(4).height = 23

      // HEADER TABEL
      const headerRow = worksheet.getRow(5)

      headerRow.values = [
        'ID Pembayaran',
        'Penghuni',
        'Kamar',
        'Periode',
        'Tanggal',
        'Jenis',
        'Metode Pembayaran',
        'Keterangan',
        'Nominal',
        'Status',
      ]

      headerRow.height = 30

      headerRow.eachCell((cell) => {
        cell.font = {
          name: 'Arial',
          size: 10,
          bold: true,
          color: { argb: 'FFFFFFFF' },
        }

        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF2461A8' },
        }

        cell.alignment = {
          horizontal: 'center',
          vertical: 'middle',
          wrapText: true,
        }

        cell.border = {
          top: { style: 'thin', color: { argb: 'FFD9E2F0' } },
          bottom: { style: 'thin', color: { argb: 'FFD9E2F0' } },
          left: { style: 'thin', color: { argb: 'FFD9E2F0' } },
          right: { style: 'thin', color: { argb: 'FFD9E2F0' } },
        }
      })

      // ISI TABEL TRANSAKSI
      transaksi.forEach((item, index) => {
        const row = worksheet.addRow({
          id: item.id,
          penghuni: item.penghuni,
          kamar: item.kamar,
          periode: item.periode,
          tanggal: formatTanggal(item.tanggal),
          jenis: item.jenis,
          metode: item.metode,
          keterangan: item.keterangan,
          nominal: item.jumlah,
          status: item.status,
        })

        row.height = 24

        row.eachCell((cell) => {
          cell.font = {
            name: 'Arial',
            size: 10,
            color: { argb: 'FF263D5B' },
          }

          cell.alignment = {
            vertical: 'middle',
            wrapText: true,
          }

          cell.border = {
            bottom: { style: 'thin', color: { argb: 'FFE3EAF2' } },
            left: { style: 'hair', color: { argb: 'FFE3EAF2' } },
            right: { style: 'hair', color: { argb: 'FFE3EAF2' } },
          }

          if (index % 2 === 1) {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFF5F8FC' },
            }
          }
        })

        row.getCell(9).numFmt = '"Rp" #,##0'

        row.getCell(9).font = {
          name: 'Arial',
          size: 10,
          bold: true,
          color: { argb: 'FF009B68' },
        }

        row.getCell(10).alignment = {
          horizontal: 'center',
          vertical: 'middle',
        }
      })

      worksheet.autoFilter = {
        from: 'A5',
        to: 'J5',
      }

      // PENGATURAN CETAK EXCEL
      worksheet.pageSetup = {
        paperSize: 9,
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        margins: {
          left: 0.25,
          right: 0.25,
          top: 0.5,
          bottom: 0.5,
          header: 0.2,
          footer: 0.2,
        },
      }

      worksheet.headerFooter = {
        oddFooter: '&LKOSTARA&RHalaman &P dari &N',
      }

      // PEMERIKSAAN DATA EKSPOR
      console.log('Jumlah transaksi untuk Excel:', transaksi.length)
      console.log('Data transaksi Excel:', transaksi)

      if (transaksi.length === 0) {
        alert('Tidak ada transaksi pada periode yang dipilih.')
        return
      }

      // MEMBUAT FILE XLSX
      const buffer = await workbook.xlsx.writeBuffer()

      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })

      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = `Laporan-KOSTARA-${tahun}-${bulan}.xlsx`

      document.body.appendChild(link)
      link.click()
      link.remove()

      setTimeout(() => URL.revokeObjectURL(url), 1000)

      console.log('File Excel berhasil dibuat.')
    } catch (err) {
      console.error('Gagal mengekspor Excel:', err)
      alert('Gagal membuat file Excel. Silakan periksa Console browser.')
    }
  }

  // EKSPOR LAPORAN PDF
  async function eksporPDF() {
    if (loading) {
      alert('Mohon tunggu, data laporan masih dimuat.')
      return
    }

    if (error) {
      alert(
        'Data laporan gagal dimuat. Silakan klik Perbarui Data terlebih dahulu.'
      )
      return
    }

    await new Promise((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(resolve)
      })
    })

    window.print()
  }

  return (
    <section className="laporan-container">
      <div className="laporan-header">
        <div>
          <span className="laporan-eyebrow">SISTEM MANAJEMEN KOS</span>
          <h1>Laporan Keuangan</h1>
          <p>
            Rekap pemasukan, tagihan, tunggakan, dan riwayat transaksi
            pembayaran kos.
          </p>
        </div>

        <div className="laporan-header-actions">
          <button
            className="laporan-export excel"
            onClick={eksporExcel}
            disabled={loading || Boolean(error)}
            type="button"
          >
            ↓ Ekspor Excel
          </button>

          <button
            className="laporan-export pdf"
            onClick={eksporPDF}
            disabled={loading || Boolean(error)}
            type="button"
          >
            {loading ? 'Memuat Data...' : '▣ Ekspor PDF'}
          </button>

          <button
            className="laporan-refresh"
            onClick={muatLaporan}
            disabled={loading}
            type="button"
          >
            {loading ? 'Memuat...' : '↻ Perbarui Data'}
          </button>
        </div>
      </div>

      {error && <div className="laporan-error">{error}</div>}

      {/* FILTER BULAN DAN TAHUN */}
      <div className="laporan-toolbar">
        <div className="laporan-filter-controls">
          <select
            value={bulan}
            onChange={(e) => setBulan(e.target.value)}
          >
            <option value="semua">Semua Bulan</option>

            {namaBulan.map((nama, index) => (
              <option
                key={nama}
                value={String(index + 1).padStart(2, '0')}
              >
                {nama}
              </option>
            ))}
          </select>

          <select
            value={tahun}
            onChange={(e) => setTahun(e.target.value)}
          >
            {tahunPilihan.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <span className="laporan-periode">
          Periode: <strong>{labelPeriode}</strong>
        </span>
      </div>

      {/* KARTU STATISTIK */}
      <div className="laporan-statistik">
        <article className="laporan-stat-card">
          <div className="stat-card-top">
            <span>PEMASUKAN BULAN INI</span>
            <span className="stat-icon biru">Rp</span>
          </div>

          <strong>
            {loading ? '...' : rupiah(statistik.totalBulan)}
          </strong>

          <small>{labelPeriode}</small>
        </article>

        <article className="laporan-stat-card">
          <div className="stat-card-top">
            <span>PEMASUKAN TAHUN INI</span>
            <span className="stat-icon biru">↗</span>
          </div>

          <strong>
            {loading ? '...' : rupiah(statistik.totalTahun)}
          </strong>

          <small>Total sepanjang tahun {tahun}</small>
        </article>

        <article className="laporan-stat-card">
          <div className="stat-card-top">
            <span>KAMAR SUDAH BAYAR</span>
            <span className="stat-icon hijau">✓</span>
          </div>

          <strong>
            {loading ? '...' : `${statistik.kamarLunas} kamar`}
          </strong>

          <small>
            {statistik.kamarLunas} kamar dengan tagihan lunas
          </small>
        </article>

        <article className="laporan-stat-card">
          <div className="stat-card-top">
            <span>KAMAR BELUM BAYAR</span>
            <span className="stat-icon merah">!</span>
          </div>

          <strong>
            {loading ? '...' : `${statistik.kamarBelum} kamar`}
          </strong>

          <small>Tunggakan {rupiah(statistik.tunggakan)}</small>
        </article>
      </div>

      {/* GRAFIK DAN RINGKASAN PEMBAYARAN */}
      <div className="laporan-visual-grid">
        <article className="laporan-panel grafik-panel">
          <div className="laporan-panel-heading">
            <div>
              <h2>▥ Grafik Pemasukan {tahun}</h2>
              <p>Pergerakan pemasukan setiap bulan</p>
            </div>
          </div>

          <div className="grafik-area">
            <div className="grafik-y-axis">
              <span>{rupiahPendek(nilaiGrafikMaksimum)}</span>
              <span>{rupiahPendek(nilaiGrafikMaksimum * 0.75)}</span>
              <span>{rupiahPendek(nilaiGrafikMaksimum * 0.5)}</span>
              <span>{rupiahPendek(nilaiGrafikMaksimum * 0.25)}</span>
              <span>Rp0</span>
            </div>

            <div className="grafik-chart">
              <div className="grafik-grid-lines">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>

              {grafik.map((item) => (
                <div className="grafik-column" key={item.kodeBulan}>
                  <div
                    className="grafik-bar-wrap"
                    title={`${item.nama}: ${rupiah(item.total)}`}
                  >
                    <div
                      className={`grafik-bar ${
                        item.kodeBulan === bulan ? 'terpilih' : ''
                      }`}
                      style={{
                        height: `${
                          item.total > 0
                            ? Math.max(
                                (item.total / nilaiGrafikMaksimum) * 100,
                                3
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>

                  <span>{item.nama.slice(0, 3)}</span>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="laporan-panel ringkasan-panel">
          <div className="laporan-panel-heading">
            <div>
              <h2>◷ Ringkasan Pembayaran</h2>
              <p>{labelPeriode}</p>
            </div>
          </div>

          <div className="ringkasan-progress">
            <div className="progress-label">
              <span>Tagihan sudah dibayar</span>
              <strong>{statistik.kamarLunas}</strong>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill hijau"
                style={{
                  width: `${
                    statistik.kamarLunas + statistik.kamarBelum
                      ? (statistik.kamarLunas /
                          (statistik.kamarLunas + statistik.kamarBelum)) *
                        100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="ringkasan-progress">
            <div className="progress-label">
              <span>Tagihan belum dibayar</span>
              <strong>{statistik.kamarBelum}</strong>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill merah"
                style={{
                  width: `${
                    statistik.kamarLunas + statistik.kamarBelum
                      ? (statistik.kamarBelum /
                          (statistik.kamarLunas + statistik.kamarBelum)) *
                        100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="ringkasan-nominal">
            <div>
              <span>Total tagihan</span>
              <strong>{rupiah(statistik.totalTagihan)}</strong>
            </div>

            <div>
              <span>Terkumpul</span>
              <strong className="teks-hijau">
                {rupiah(statistik.terkumpul)}
              </strong>
            </div>

            <div>
              <span>Tunggakan</span>
              <strong className="teks-merah">
                {rupiah(statistik.tunggakan)}
              </strong>
            </div>
          </div>
        </article>
      </div>

      {/* NOTIFIKASI DAN TUNGGAKAN */}
      <div className="laporan-visual-grid bawah-grid">
        <article className="laporan-panel notifikasi-panel">
          <div className="laporan-panel-heading">
            <div>
              <h2>♧ Notifikasi Terbaru</h2>
              <p>
                Pembayaran yang baru diterima pada {labelPeriode}
              </p>
            </div>
          </div>

          {loading ? (
            <p className="laporan-empty">
              Sedang memuat notifikasi...
            </p>
          ) : notifikasi.length === 0 ? (
            <p className="laporan-empty">Belum ada pembayaran.</p>
          ) : (
            notifikasi.map((item, index) => (
              <div
                className="notifikasi-item"
                key={`${item.tanggal}-${index}`}
              >
                <span className="notifikasi-icon">Rp</span>

                <div>
                  <strong>
                    Pembayaran diterima - {item.nama}
                  </strong>

                  <p>
                    {rupiah(item.jumlah)} · {formatTanggal(item.tanggal)}
                  </p>
                </div>
              </div>
            ))
          )}
        </article>

        <article className="laporan-panel tunggakan-panel">
          <div className="laporan-panel-heading">
            <div>
              <h2>! Belum Membayar</h2>
              <p>Daftar tagihan yang masih memiliki sisa</p>
            </div>
          </div>

          {loading ? (
            <p className="laporan-empty">
              Sedang memuat tunggakan...
            </p>
          ) : transaksiTerlambat.length === 0 ? (
            <p className="laporan-empty">Tidak ada tunggakan.</p>
          ) : (
            transaksiTerlambat.map((item, index) => (
              <div
                className="tunggakan-item"
                key={`${item.nama}-${index}`}
              >
                <div>
                  <strong>{item.nama}</strong>

                  <small>
                    Kamar {item.kamar} · Jatuh tempo{' '}
                    {formatTanggal(item.tempo)}
                  </small>
                </div>

                <strong className="teks-merah">
                  {rupiah(item.sisa)}
                </strong>
              </div>
            ))
          )}
        </article>
      </div>

      {/* RIWAYAT TRANSAKSI */}
      <article className="laporan-panel riwayat-panel">
        <div className="laporan-panel-heading riwayat-heading">
          <div>
            <h2>▤ Riwayat Transaksi</h2>
            <p>
              Seluruh transaksi pada periode {labelPeriode}
            </p>
          </div>

          <span className="jumlah-transaksi">
            {loading ? 'Memuat...' : `${transaksi.length} transaksi`}
          </span>
        </div>

        <div className="laporan-table-wrapper">
          <table className="laporan-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Penghuni</th>
                <th>Kamar</th>
                <th>Periode</th>
                <th>Tagihan / Jenis</th>
                <th>Dibayar</th>
                <th>Tgl. Bayar</th>
                <th>Metode</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {transaksi.map((item) => (
                <tr key={`${item.jenis}-${item.id}`}>
                  <td className="id-transaksi">{item.id}</td>

                  <td>
                    <strong>{item.penghuni}</strong>
                  </td>

                  <td>{item.kamar}</td>
                  <td>{item.periode}</td>
                  <td>{item.jenis}</td>

                  <td className="nominal-masuk">
                    {rupiah(item.jumlah)}
                  </td>

                  <td>{formatTanggal(item.tanggal)}</td>
                  <td>{item.metode}</td>

                  <td>
                    <span className="laporan-status status-lunas">
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}

              {!loading && transaksi.length === 0 && (
                <tr>
                  <td colSpan="9" className="laporan-kosong">
                    Belum ada transaksi pada periode ini.
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td colSpan="9" className="laporan-kosong">
                    Sedang mengambil data laporan...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  )
}

export default LaporanKeuangan
