import { BrowserRouter } from "react-router-dom";
import { ErrorBoundary } from "./components/common/index.ts";
import { AuthProvider } from "./context/AuthContext.tsx";
import { AppRouter } from "./routes/AppRouter.tsx";

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
