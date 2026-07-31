'use client'

import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AccordionContextType {
  openItem: string | null
  setOpenItem: (value: string | null) => void
}

const AccordionContext = React.createContext<AccordionContextType | undefined>(undefined)

interface AccordionProps {
  type?: 'single' | 'multiple'
  collapsible?: boolean
  children: React.ReactNode
}

const Accordion = React.forwardRef<HTMLDivElement, AccordionProps>(
  ({ type = 'single', collapsible = false, children, ...props }, ref) => {
    const [openItem, setOpenItem] = React.useState<string | null>(null)

    const handleSetOpenItem = (value: string | null) => {
      if (type === 'single') {
        setOpenItem(collapsible && openItem === value ? null : value)
      } else {
        setOpenItem(value)
      }
    }

    return (
      <div ref={ref} {...props}>
        <AccordionContext.Provider value={{ openItem, setOpenItem: handleSetOpenItem }}>
          {children}
        </AccordionContext.Provider>
      </div>
    )
  }
)
Accordion.displayName = 'Accordion'

const AccordionItem = React.forwardRef<HTMLDivElement, { value: string; children: React.ReactNode }>(
  ({ value, children, ...props }, ref) => (
    <div ref={ref} className="border-b border-border" {...props}>
      {children}
    </div>
  )
)
AccordionItem.displayName = 'AccordionItem'

const AccordionTrigger = React.forwardRef<
  HTMLButtonElement,
  { children: React.ReactNode; className?: string }
>(({ children, className, ...props }, ref) => {
  const context = React.useContext(AccordionContext)
  const [isOpen, setIsOpen] = React.useState(false)

  if (!context) return null

  return (
    <button
      ref={ref}
      className={cn(
        'flex flex-1 items-center justify-between py-4 px-2 font-medium transition-all hover:text-accent',
        className
      )}
      onClick={() => {
        setIsOpen(!isOpen)
        context.setOpenItem(isOpen ? null : (props as any).value || '')
      }}
      {...props}
    >
      {children}
      <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform duration-200', isOpen && 'rotate-180')} />
    </button>
  )
})
AccordionTrigger.displayName = 'AccordionTrigger'

const AccordionContent = React.forwardRef<
  HTMLDivElement,
  { children: React.ReactNode; className?: string }
>(({ children, className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('overflow-hidden text-sm transition-all', className)}
    {...props}
  >
    <div className="pb-4 pt-0 px-2">{children}</div>
  </div>
))
AccordionContent.displayName = 'AccordionContent'

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
