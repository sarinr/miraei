import React, { useState } from "react";
import { useNavigate } from "react-router";
import { Lock, Mail, ArrowRight, Wind } from "lucide-react";
import { useAcStore } from "../store/useAcStore";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  const login = useAcStore((state) => state.login);
  const error = useAcStore((state) => state.error);
  const loading = useAcStore((state) => state.loading);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (email && password) {
      const success = await login(email, password);
      if (success) {
        navigate("/home");
      }
    }
  };

  return (
    <div className="flex flex-col h-full w-full absolute inset-0 z-10 bg-gray-50 dark:bg-gray-900 transition-transform duration-300">
      <div className="flex-1 flex flex-col justify-center px-8 z-10">
        <div className="mb-10 text-center">
          <div className="w-20 h-20 bg-brand-500 rounded-4xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-brand-500/40 transform rotate-[-10deg] hover:rotate-0 transition-transform duration-300">
            <Wind className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight mb-2">
            Smart Air
          </h1>
          <p className="text-gray-500 dark:text-gray-400 font-medium text-sm">
            Control your climate from anywhere
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm font-semibold text-center animate-shake">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">
              Email
            </label>
            <div className="relative">
              <Mail className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl py-4 pl-12 pr-4 text-gray-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500 transition-shadow"
                placeholder="hello@example.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">
              Password
            </label>
            <div className="relative">
              <Lock className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl py-4 pl-12 pr-4 text-gray-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500 transition-shadow"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 mt-8 rounded-2xl bg-brand-500 text-white font-bold text-lg shadow-lg shadow-brand-500/40 hover:bg-brand-600 active:scale-95 transition-all flex justify-center items-center gap-2 group disabled:opacity-70 disabled:active:scale-100"
          >
            {loading ? 'Signing In...' : 'Sign In'}
            {!loading && <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
          </button>
        </form>
      </div>

      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-1/2 bg-linear-to-b from-brand-500/10 to-transparent pointer-events-none"></div>
    </div>
  );
}
