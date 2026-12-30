import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";
import Login from "./Login";
import Register from "./Register";
import "./Auth.css";

/**
 * AuthPage
 *
 * Replicates the full animated Login ↔ Register sliding panel
 * from the original HTML/CSS/JS implementation.
 *
 * State:
 *   isActive — mirrors the `.container.active` class in the original
 */
export default function AuthPage() {
    const [isActive, setIsActive] = useState(true);
    const [isOAuthLoggingIn, setIsOAuthLoggingIn] = useState(false);
    const navigate = useNavigate();
    const { handleOAuthSuccess } = useAppContext();

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const token = params.get("token");
        if (token) {
            setIsOAuthLoggingIn(true);
            handleOAuthSuccess(token)
                .then((user) => {
                    window.history.replaceState({}, document.title, window.location.pathname);
                    if (user.role === "ADMIN") {
                        navigate("/admin");
                    } else {
                        navigate("/dashboard");
                    }
                })
                .catch((error) => {
                    console.error("Google authentication failed:", error);
                    setIsOAuthLoggingIn(false);
                    alert("Google authentication failed. Please try again.");
                });
        }
    }, [handleOAuthSuccess, navigate]);

    if (isOAuthLoggingIn) {
        return (
            <div className="auth-page flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950">
                <div className="text-center space-y-4">
                    <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent dark:border-sky-400 dark:border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <h2 className="text-xl font-bold text-slate-800 dark:text-white">Authenticating with Google...</h2>
                    <p className="text-sm text-slate-500">Please wait while we synchronize your profile.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="auth-page">

            {/* ── Main Card ──────────────────────────────── */}
            <div className={`container ${isActive ? "active" : ""}`}>

                {/* ── Login Form ─────────────────────────── */}
                <div className="form-container login-container">
                    <Login onSuccess={(data) => console.log("Login data:", data)} />
                </div>

                {/* ── Register Form ──────────────────────── */}
                <div className="form-container register-container">
                    <Register
                        onSuccess={() => {
                            setIsActive(false);
                        }}
                    />
                </div>

                {/* ── Sliding Toggle Panel ───────────────── */}
                <div className="toggle-container">
                    <div className="toggle">

                        {/* Left panel — shown when Register is active */}
                        <div className="toggle-panel toggle-left">
                            <h1>Welcome Back!</h1>
                            <p>Already have an account?</p>
                            <button
                                className="hidden-btn"
                                onClick={() => setIsActive(false)}
                            >
                                Login
                            </button>
                        </div>

                        {/* Right panel — shown when Login is active */}
                        <div className="toggle-panel toggle-right">
                            <h1>Hello, Friend!</h1>
                            <p>Don't have an account?</p>
                            <button
                                className="hidden-btn"
                                onClick={() => setIsActive(true)}
                            >
                                Register
                            </button>
                        </div>

                    </div>
                </div>
                {/* ─────────────────────────────────────────── */}

            </div>
        </div>
    );
}
