import { InputHTMLAttributes, forwardRef } from 'react'

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(({ className = '', ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={`flex h-11 w-full rounded-xl border border-zinc-300/90 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 shadow-sm shadow-zinc-200/40 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 disabled:opacity-50 disabled:bg-zinc-50 ${className}`}
      {...props}
    />
  )
})
Input.displayName = 'Input'