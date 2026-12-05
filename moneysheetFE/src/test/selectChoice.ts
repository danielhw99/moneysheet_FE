import { fireEvent, screen, within } from '@testing-library/react'
import { mockDialog } from './mockDialog'
mockDialog()
export function selectChoice(trigger: HTMLElement, value: string) {
 fireEvent.click(trigger)
 const option=within(screen.getByRole('listbox')).getAllByRole('option').find(item=>item.getAttribute('data-value')===value)
 if(!option)throw new Error(`Choice not found: ${value}`)
 fireEvent.click(option)
}
