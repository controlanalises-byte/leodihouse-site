import { useState, useEffect } from 'react'

// Sistema de toast compartilhado entre App e componentes separados
let toastFn = null

export const showToast = (msg, type = 'info') => toastFn && toastFn(msg, type)

export function Toast() {
  const [toast, setToast] = useState(null)
  useEffect(() => {
    toastFn = (msg, type) => {
      setToast({ msg, type })
      setTimeout(() => setToast(null), 3500)
    }
  }, [])
  if (!toast) return null
  return <div className={`toast ${toast.type}`}>{toast.msg}</div>
}