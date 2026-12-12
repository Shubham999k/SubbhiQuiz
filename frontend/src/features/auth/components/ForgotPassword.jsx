import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2, ArrowLeft, MailCheck, KeyRound } from "lucide-react";
import { api } from "../../../services/api";
import AuthBackground from "./AuthBackground";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [resetUrl, setResetUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) {
      setMessage("");
      return;
    }
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cooldown > 0) return;
    setError("");
    setMessage("");
    setResetUrl("");
    setIsLoading(true);

    try {
      const data = await api.forgotPassword(email);
      setMessage(data.message);
      setCooldown(900);
      if (data.resetUrl) {
        setResetUrl(data.resetUrl);
      }
    } catch (err) {
      setError(err.message || "Failed to send reset email");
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
          <KeyRound className="w-6 h-6" />
        </div>
        <h2 className="text-center text-3xl font-extrabold tracking-tight text-base-content">
          Reset your password
        </h2>
        <p className="mt-2 text-center text-sm text-base-content/70">
          Enter your email address and we&apos;ll send you a link to reset your
          password.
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

            {message && (
              <div className="bg-success/10 border border-green-200 text-success px-4 py-3 rounded-md text-sm space-y-2">
                <div className="flex items-center gap-2 font-medium">
                  <MailCheck className="h-4 w-4 shrink-0" />
                  <span>{message}</span>
                </div>
                {resetUrl && (
                  <div className="pt-1">
                    <Link
                      to={new URL(resetUrl).pathname}
                      className="underline font-semibold break-all"
                    >
                      Click here to reset password now
                    </Link>
                  </div>
                )}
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
              <button
                type="submit"
                disabled={isLoading || cooldown > 0}
                className="flex w-full justify-center rounded-md bg-primary px-3 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-70"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : cooldown > 0 ? (
                  `Resend in ${formatTime(cooldown)}`
                ) : (
                  "Send reset link"
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-indigo-500"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to sign in
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default ForgotPassword;
