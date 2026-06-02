declare module 'react-day-picker' {
  import * as React from 'react'

  export interface DayPickerProps {
    showOutsideDays?: boolean
    className?: string
    classNames?: Record<string, string>
    captionLayout?: 'label' | 'dropdown'
    buttonVariant?: string
    formatters?: {
      formatMonthDropdown?: (date: Date) => string
    }
    components?: {
      Root?: React.FC<any>
      Chevron?: React.FC<any>
      DayButton?: React.FC<any>
      WeekNumber?: React.FC<any>
    }
    [key: string]: any
  }

  export const DayPicker: React.FC<DayPickerProps>
  export function getDefaultClassNames(): Record<string, string>
  export const DayButton: React.FC<any>
}
