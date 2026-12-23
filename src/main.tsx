import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'
import { worker } from './mocks/browser'

const root = createRoot(document.getElementById('root')!)

// The dev server and the demo build only (D61): the default build drops the import.
if (import.meta.env.MODE !== 'production') {
  import('./dev/mount').then(
    (dev) => dev.mountDevPanel(),
    (error: unknown) => console.error(error), // The app works without the panel.
  )
}

// 'always': the mock answers offline too, and a paused request would show no error.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { networkMode: 'always', retry: false },
    mutations: { networkMode: 'always' },
  },
})

// The API of this application is the mock, so it starts in every build, before the first render.
worker.start({ onUnhandledFrame: 'bypass' }).then(
  () =>
    root.render(
      <StrictMode>
        <QueryClientProvider client={queryClient}>
          <App />
        </QueryClientProvider>
      </StrictMode>,
    ),
  (error: unknown) => {
    console.error(error)
    root.render(
      <p role="alert">
        Не удалось запустить тестовый сервер приложения. Обновите страницу или откройте её в другом браузере.
      </p>,
    )
  },
)
