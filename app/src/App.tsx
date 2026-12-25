import { AppProvider } from "./context/AppContext";
import { AppRoutes } from "./components/AppRoutes";

export default function App() {
  return (
    <AppProvider>
      <div className="shell">
        <AppRoutes />
      </div>
    </AppProvider>
  );
}
