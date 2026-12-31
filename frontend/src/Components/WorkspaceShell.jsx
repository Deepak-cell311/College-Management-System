import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { GraduationCap, LogOut, Menu, X, ChevronRight } from 'lucide-react';
import './workspace.css';

const Navigation = ({role, items, onLogout, onNavigate}) => (
    <nav aria-label={`${role} workspace navigation`} className="workspace-nav">
        <span className="workspace-nav-caption">WORKSPACE</span>
        {items.map(({label, path, icon: Icon}) => (
            <NavLink key={path} to={path} onClick={onNavigate} className={({isActive}) => `workspace-nav-link${isActive ? ' active' : ''}`}>
                <Icon size={19} aria-hidden="true" /><span>{label}</span>
            </NavLink>
        ))}
        <button className="workspace-logout" onClick={onLogout}><LogOut size={19} aria-hidden="true" />Logout</button>
    </nav>
);

const Brand = ({role}) => <div className="workspace-brand"><span className="workspace-brand-icon"><GraduationCap size={25} aria-hidden="true" /></span><div><strong>Apex Campus</strong><small>{role} workspace</small></div></div>;

export default function WorkspaceShell({role, items, onLogout}) {
    const location = useLocation();
    const dialog = useRef(null);
    const button = useRef(null);
    const [menu, setMenu] = useState(false);
    const current = items.find(({path}) => location.pathname === path || location.pathname.startsWith(path + '/'))?.label || 'Overview';
    function closeMenu() { dialog.current?.close(); }
    function openMenu() { dialog.current?.showModal(); setMenu(true); }
    useEffect(() => {
        const media = window.matchMedia('(min-width: 900px)');
        function onChange(event) { if (event.matches) dialog.current?.close(); }
        media.addEventListener('change', onChange);
        return () => media.removeEventListener('change', onChange);
    }, []);
    const logout = () => { closeMenu(); onLogout(); };
    return <div className="workspace-shell">
        <a className="workspace-skip" href="#workspace-main">Skip to content</a>
        <aside className="workspace-sidebar">
            <Brand role={role} />
            <Navigation role={role} items={items} onLogout={logout} />
        </aside>
        <dialog className="workspace-drawer" id={`${role.toLowerCase()}-navigation`} aria-label={`${role} navigation`} ref={dialog} onClose={() => { setMenu(false); if (button.current?.offsetWidth) button.current.focus(); }} onClick={event => { if (event.target === event.currentTarget) closeMenu(); }}>
            <div className="workspace-drawer-inner">
                <div className="workspace-drawer-header"><Brand role={role}/><button className="workspace-icon-button" aria-label={`Close ${role.toLowerCase()} navigation`} onClick={closeMenu}><X size={22}/></button></div>
                <Navigation role={role} items={items} onLogout={logout} onNavigate={closeMenu} />
            </div>
        </dialog>
        <div className="workspace-column">
            <header className="workspace-topbar">
                <button className="workspace-menu workspace-icon-button" ref={button} onClick={openMenu} aria-label={`Open ${role.toLowerCase()} navigation`} aria-expanded={menu} aria-controls={`${role.toLowerCase()}-navigation`}><Menu size={23}/></button>
                <div className="workspace-breadcrumb"><span>{role}</span><ChevronRight size={14} aria-hidden="true"/><strong>{current}</strong></div>
                <span className="workspace-role"><span aria-hidden="true">{role[0]}</span>{role}</span>
            </header>
            <main className="workspace-content" id="workspace-main" tabIndex="-1"><div className="workspace-content-inner"><Outlet /></div></main>
        </div>
    </div>;
}
