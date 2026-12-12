import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../app/providers/AuthContext";
import { motion } from "framer-motion";
import { BookOpen, Eye, EyeOff, Loader2, Mail, Lock } from "lucide-react";
import AuthBackground from "./AuthBackground";

const Login = () => {
  const [email, setEmail] = useState(
    () => localStorage.getItem("quiz_remembered_email") || "",
  );
  const [password, setPassword] = useState(() => {
    try {
      const saved = localStorage.getItem("quiz_remembered_password");
      return saved ? atob(saved) : "";
    } catch {
      return "";
    }
  });
  const [rememberMe, setRememberMe] = useState(() =>
    Boolean(localStorage.getItem("quiz_remembered_email")),
  );
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || "/dashboard";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      await login(email, password, rememberMe);
      if (rememberMe) {
        localStorage.setItem("quiz_remembered_email", email);
        localStorage.setItem("quiz_remembered_password", btoa(password));
      } else {
        localStorage.removeItem("quiz_remembered_email");
        localStorage.removeItem("quiz_remembered_password");
      }
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Failed to login");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden flex-1 flex flex-col justify-center px-4 sm:px-6 py-8 lg:px-8 bg-base-200">
      <AuthBackground />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative sm:mx-auto sm:w-full sm:max-w-md text-center"
      >
        <div className="mx-auto w-12 h-12 rounded-2xl bg-primary/15 text-primary border border-primary/20 flex items-center justify-center mb-4 shadow-sm">
          <BookOpen className="w-6 h-6" />
        </div>
        <h2 className="text-center text-3xl font-extrabold tracking-tight text-base-content">
          Sign in to your account
        </h2>
        <p className="mt-2 text-center text-sm text-base-content/70">
          Or{" "}
          <Link
            to="/register"
            className="font-semibold text-primary hover:underline"
          >
            create a new account
          </Link>
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
        className="relative mt-7 sm:mx-auto sm:w-full sm:max-w-md"
      >
        <div className="bg-base-100/95 backdrop-blur-md py-8 px-5 shadow-xl rounded-2xl sm:px-10 border border-base-300">
          <form className="space-y-4" onSubmit={handleSubmit}>
            {error && (
              <div className="bg-error/10 border border-red-200 text-error px-4 py-3 rounded-md text-sm">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium leading-6 text-base-content"
              >
                Email address
              </label>
              <div className="mt-2">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full rounded-md border-0 py-1.5 px-3 text-base-content ring-1 ring-inset ring-gray-300 placeholder:text-base-content/50 focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium leading-6 text-base-content"
              >
                Password
              </label>
              <div className="mt-2 relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full rounded-md border-0 py-1.5 px-3 pr-10 text-base-content ring-1 ring-inset ring-gray-300 placeholder:text-base-content/50 focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-base-content/50 hover:text-base-content/70"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="checkbox checkbox-primary checkbox-sm rounded border-base-300 cursor-pointer"
                />
                <label
                  htmlFor="remember-me"
                  className="ml-2 block text-sm text-base-content cursor-pointer"
                >
                  Remember me
                </label>
              </div>

              <div className="text-sm">
                <Link
                  to="/forgot-password"
                  className="font-medium text-primary hover:text-indigo-500"
                >
                  Forgot your password?
                </Link>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full justify-center rounded-md bg-primary px-3 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-70"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  "Sign in"
                )}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
