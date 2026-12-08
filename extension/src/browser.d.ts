// Minimal typings for the Firefox WebExtension APIs this extension uses.
// Firefox exposes a promise-based `browser` global in extension contexts.
declare namespace browser {
  namespace runtime {
    function sendMessage<T = unknown>(message: unknown): Promise<T>
    function openOptionsPage(): Promise<void>
    const onMessage: {
      addListener(cb: (message: unknown, sender: unknown) => Promise<unknown> | undefined): void
    }
  }
  namespace storage {
    const local: {
      get(keys: string | string[]): Promise<Record<string, unknown>>
      set(items: Record<string, unknown>): Promise<void>
      remove(keys: string | string[]): Promise<void>
    }
  }
  namespace action {
    const onClicked: { addListener(cb: () => void): void }
  }
}
