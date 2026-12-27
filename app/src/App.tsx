import { AppProvider } from "./context/AppContext";
import { AppRoutes } from "./components/AppRoutes";
import { NotificationScheduler } from "./components/NotificationScheduler";

export default function App() {
  return (
    <AppProvider>
      <NotificationScheduler />
      <div className="shell">
        <AppRoutes />
      </div>
    </AppProvider>
  );
}
