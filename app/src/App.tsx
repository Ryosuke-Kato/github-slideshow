import { AppProvider } from "./context/AppContext";
import { AuthProvider } from "./context/AuthContext";
import { AppRoutes } from "./components/AppRoutes";

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <div className="shell">
          <AppRoutes />
        </div>
      </AppProvider>
    </AuthProvider>
  );
}
