import { useEffect } from "react";
import { Routes, Route, useNavigate, useLocation } from "react-router";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Device from "./pages/Device";
import Profiles from "./pages/Profiles";
import { useAcStore } from "./store/useAcStore";

function App() {
  const checkAuthStatus = useAcStore((state) => state.checkAuthStatus);
  const isAuthenticated = useAcStore((state) => state.isAuthenticated);
  const isLoadingAuth = useAcStore((state) => state.isLoadingAuth);
  const theme = useAcStore((state) => state.theme);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated && location.pathname !== "/") {
      navigate("/");
    }
  }, [isLoadingAuth, isAuthenticated, location.pathname, navigate]);

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center transition-colors duration-500"></div>
    );
  }

  return (
    <>
      <div className="bg-white dark:bg-gray-800 w-full max-w-100 overflow-hidden relative flex flex-col h-212.5 max-h-screen">
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/home" element={<Home />} />
          <Route path="/device" element={<Device />} />
          <Route path="/profiles" element={<Profiles />} />
        </Routes>
      </div>
    </>
  );
}

export default App;
