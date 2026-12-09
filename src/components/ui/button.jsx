import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

const variants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4',
  {
    variants: {
      variant: {
        default: 'bg-[#c2f1ce] text-[#163522] hover:bg-[#a7e2b7]',
        outline: 'border border-[#424748] bg-[#292d2d] text-[#ecf1ee] hover:bg-[#343b37]',
        ghost: 'text-[#c1cbc5] hover:bg-[#303833]',
      },
      size: { default: 'h-10 px-4', icon: 'size-9', large: 'h-12 px-5' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export function Button({ asChild, className, variant, size, ...props }) {
  const Component = asChild ? Slot : 'button'
  return <Component className={twMerge(clsx(variants({ variant, size }), className))} {...props} />
}
