import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import type { OutletContext, Session } from '../types/auth.ts'

interface SiteLayoutProps extends OutletContext {
  user: Session | null
  sessionError?: string
}

export default function SiteLayout({ user, setUser, sessionError = '' }: SiteLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <>
      <header className="site-header">
        <div className="site-header__top">
          <Link className="site-brand" to="/" aria-label="Entradas UCB, inicio" onClick={closeMenu}>
            Entradas UCB
          </Link>
          <button
            className="site-menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((isOpen) => !isOpen)}
          >
            <span className="site-menu-toggle__icon" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
        <nav
          className={`site-nav${menuOpen ? ' site-nav--open' : ''}`}
          id="primary-navigation"
          aria-label="Navegación principal"
        >
          <NavLink to="/" onClick={closeMenu}>Eventos</NavLink>
          {user ? (
            <>
              <NavLink to="/carrito" onClick={closeMenu}>Carrito</NavLink>
              <NavLink to="/mis-entradas" onClick={closeMenu}>Mis entradas</NavLink>
              <NavLink to="/perfil" onClick={closeMenu}>Perfil</NavLink>
              {user.role === 'admin' && (
                <>
                  <NavLink to="/admin/eventos" onClick={closeMenu}>Administrar eventos</NavLink>
                  <NavLink to="/admin/usuarios" onClick={closeMenu}>Administrar usuarios</NavLink>
                </>
              )}
            </>
          ) : (
            <NavLink to="/login" onClick={closeMenu}>Iniciar sesión</NavLink>
          )}
        </nav>
      </header>
      {sessionError && <p className="site-alert" role="alert">{sessionError}</p>}
      <Outlet context={{ user, setUser }} />
      <footer className="site-footer">
        <p>Entradas UCB · Plataforma de eventos</p>
      </footer>
    </>
  )
}
