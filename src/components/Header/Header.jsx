import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import "./Header.css";

export default function Header({ onOpenLogin, onOpenRegister }) {
    const { user, logout } = useAuth();
    const [showDetails, setShowDetails] = useState(false);
    const accountRef = useRef(null);

    // закрываем поповер по клику вне аватара/карточки
    useEffect(() => {
        function handleClickOutside(e) {
            if (accountRef.current && !accountRef.current.contains(e.target)) {
                setShowDetails(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <header className="app-header">
            <div className="app-header__brand">
                <span className="app-header__mark">▣</span>
                <span className="app-header__wordmark">TASK / LEDGER</span>
            </div>

            {user ? (
                <div className="app-header__account" ref={accountRef}>
                    <button
                        type="button"
                        className="app-header__avatar"
                        onClick={() => setShowDetails((s) => !s)}
                        aria-expanded={showDetails}
                        aria-label="Показать данные пользователя"
                    >
                        {(user.username || user.email)?.[0]?.toUpperCase() || "?"}
                    </button>

                    {showDetails ? (
                        <div className="app-header__popover">
                            <div className="app-header__popover-row">
                                <span className="app-header__popover-label">Username</span>
                                <span className="app-header__popover-value">{user.username || "—"}</span>
                            </div>
                            <div className="app-header__popover-row">
                                <span className="app-header__popover-label">Email</span>
                                <span className="app-header__popover-value">{user.email || "—"}</span>
                            </div>
                        </div>
                    ) : null}

                    <span className="app-header__email">{user.username || user.email}</span>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
                        Выйти
                    </button>
                </div>
            ) : (
                <div className="app-header__actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenLogin}>
                        Войти
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={onOpenRegister}>
                        Регистрация
                    </button>
                </div>
            )}
        </header>
    );
}