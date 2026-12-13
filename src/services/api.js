const API_URL = import.meta.env.VITE_API_URL

// Mengirim permintaan ke backend KOSTARA
export async function apiRequest(aksi, data = {}, token = '') {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        aksi,
        data,
        token,
      }),
    })

    if (!response.ok) {
      throw new Error(
        `Server memberikan respons HTTP ${response.status}`
      )
    }

    const result = await response.json()

    if (!result.success) {
      throw new Error(
        result.message || 'Permintaan ke server gagal'
      )
    }

    return result.data
  } catch (error) {
    console.error('KOSTARA API Error:', error)
    throw error
  }
}