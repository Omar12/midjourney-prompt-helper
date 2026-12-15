import { describe, test, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FlagControls } from './FlagControls'
import { PromptHints } from '@/ui/PreviewPane/PromptHints'
import { useBuildSession } from '@/state/buildSession'

function reset(selectedVersionId: string | null) {
  useBuildSession.setState({
    intent: '',
    chips: [],
    selectedVersionId,
    flagValues: {},
    setFlags: {},
  })
}

describe('V9 flag controls', () => {
  beforeEach(() => reset('v9'))

  test('V9 shows Thinking and Resolution, hides Omni Reference', () => {
    render(<FlagControls />)
    expect(screen.getByText('Thinking')).toBeInTheDocument()
    expect(screen.getByText('Resolution')).toBeInTheDocument()
    expect(screen.queryByText('Omni Reference (--oref)')).toBeNull()
  })

  test('V7 shows Omni Reference, hides Thinking and Resolution', () => {
    reset('v7')
    render(<FlagControls />)
    expect(screen.getByText('Omni Reference (--oref)')).toBeInTheDocument()
    expect(screen.queryByText('Thinking')).toBeNull()
    expect(screen.queryByText('Resolution')).toBeNull()
  })

  test('toggling Thinking sets the flag to true', async () => {
    render(<FlagControls />)
    await userEvent.click(screen.getByRole('switch', { name: 'Enable Thinking' }))
    const s = useBuildSession.getState()
    expect(s.setFlags.thinking).toBe(true)
    expect(s.flagValues.thinking).toBe(true)
  })

  test('tile direction options only show on V9', async () => {
    const { unmount } = render(<FlagControls />)
    expect(screen.getByRole('button', { name: 'Horizontal' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Vertical' }))
    expect(useBuildSession.getState().flagValues.tile).toBe('y')
    unmount()

    reset('v8.2')
    render(<FlagControls />)
    expect(screen.getByRole('button', { name: 'Both ways' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Horizontal' })).toBeNull()
  })

  test('selecting HD sets quality and the clear button unsets it', async () => {
    render(<FlagControls />)
    await userEvent.click(screen.getByRole('button', { name: 'HD (final)' }))
    expect(useBuildSession.getState().flagValues.quality).toBe('hd')
    await userEvent.click(screen.getByRole('button', { name: 'Clear Resolution' }))
    expect(useBuildSession.getState().setFlags.quality).toBe(false)
  })
})

describe('PromptHints', () => {
  test('renders nothing with no hints', () => {
    const { container } = render(<PromptHints hints={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  test('renders warnings and tips as plain text', () => {
    render(
      <PromptHints
        hints={[
          { id: 'a', level: 'warning', message: '<b>left out</b>' },
          { id: 'b', level: 'tip', message: 'try SD' },
        ]}
      />,
    )
    expect(screen.getByText('<b>left out</b>')).toBeInTheDocument()
    expect(screen.getByText('try SD')).toBeInTheDocument()
    expect(screen.getByText('Warning:')).toBeInTheDocument()
    expect(screen.getByText('Tip:')).toBeInTheDocument()
  })
})
