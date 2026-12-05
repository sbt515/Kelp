export {}

declare global {
  interface Window {
    kelp?: {
      load: () => Promise<string | null>
      save: (data: string) => Promise<boolean>
    }
  }
}
