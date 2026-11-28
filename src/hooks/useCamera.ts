import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraStatus = 'idle' | 'requesting' | 'ready' | 'denied' | 'unavailable' | 'error'
export type CameraFacing = 'user' | 'environment'

const CONSTRAINT_ERRORS = new Set(['NotFoundError', 'OverconstrainedError'])

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [status, setStatus] = useState<CameraStatus>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [facing, setFacing] = useState<CameraFacing>('user')

  const stop = useCallback(() => {
    const stream = streamRef.current
    if (stream) {
      for (const track of stream.getTracks()) track.stop()
      streamRef.current = null
    }
    const video = videoRef.current
    if (video) video.srcObject = null
    setStatus((previous) => (previous === 'ready' ? 'idle' : previous))
  }, [])

  const start = useCallback(
    async (nextFacing?: CameraFacing): Promise<CameraFacing | null> => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('unavailable')
        setMessage('Browser ini tidak menyediakan akses kamera. Coba Chrome, Safari, atau Edge terbaru.')
        return null
      }

      const target = nextFacing ?? facing
      setStatus('requesting')
      setMessage(null)

      // Lepas stream lama supaya kamera tidak dipakai dua sesi sekaligus.
      const previous = streamRef.current
      if (previous) {
        for (const track of previous.getTracks()) track.stop()
        streamRef.current = null
      }
      const video = videoRef.current
      if (video) video.srcObject = null

      const request = (mode: CameraFacing) =>
        navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        })

      try {
        let used: CameraFacing = target
        let stream: MediaStream
        try {
          stream = await request(target)
        } catch (error) {
          // Sebagian perangkat tidak punya kamera belakang: kembali ke depan.
          const name = error instanceof DOMException ? error.name : ''
          if (target === 'environment' && CONSTRAINT_ERRORS.has(name)) {
            used = 'user'
            stream = await request('user')
          } else {
            throw error
          }
        }

        streamRef.current = stream
        setFacing(used)
        if (video) {
          video.srcObject = stream
          await video.play().catch(() => undefined)
        }
        setStatus('ready')
        return used
      } catch (error) {
        const name = error instanceof DOMException ? error.name : ''
        if (name === 'NotAllowedError' || name === 'SecurityError') {
          setStatus('denied')
          setMessage('Izin kamera ditolak. Kamu bisa mengizinkannya lewat ikon kamera di address bar, atau pakai foto dari galeri.')
        } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
          setStatus('unavailable')
          setMessage('Tidak ada kamera yang terdeteksi. Unggah foto dari galeri untuk tetap lanjut.')
        } else {
          setStatus('error')
          setMessage('Kamera gagal dimulai. Coba muat ulang halaman atau pakai foto dari galeri.')
        }
        return null
      }
    },
    [facing],
  )

  const flip = useCallback(
    () => start(facing === 'user' ? 'environment' : 'user'),
    [facing, start],
  )

  useEffect(() => stop, [stop])

  return { videoRef, status, message, start, stop, facing, flip }
}
