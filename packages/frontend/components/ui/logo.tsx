import Image from 'next/image'
import { cn } from '@/lib/utils'

interface LogoProps {
  className?: string
  size?: number
  variant?: 'default' | 'icon-only'
}

export function Logo({ className, size = 32, variant = 'default' }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Image
        src="/logo.png"
        alt="Julie Logo"
        width={size}
        height={size}
        className="rounded-lg"
        priority
      />
      {variant === 'default' && (
        <span className="font-semibold text-lg">Julie</span>
      )}
    </div>
  )
}

export function LogoIcon({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <Image
      src="/logo.png"
      alt="Julie"
      width={size}
      height={size}
      className={cn('rounded-lg', className)}
      priority
    />
  )
}
