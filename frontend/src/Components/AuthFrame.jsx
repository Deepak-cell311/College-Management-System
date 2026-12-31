import { GraduationCap, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import './auth-frame.css';
export default function AuthFrame({title, description, children, returnTo='/dashboard'}) {
    return <main className="campus-auth">
        <section className="campus-auth-intro">
            <Link className="campus-auth-back" to={returnTo}><ArrowLeft size={17}/>Back to workspace selection</Link>
            <div><span className="campus-auth-icon"><GraduationCap size={30}/></span><p className="campus-auth-brand">Apex Campus</p><p className="campus-auth-tagline">One campus.<br/>Connected learning.</p><p className="campus-auth-note">An integrated workspace for students, teachers and college administrators.</p></div>
        </section>
        <section className="campus-auth-panel" aria-labelledby="campus-auth-title"><div className="campus-auth-card">
            <h1 id="campus-auth-title">{title}</h1><p>{description}</p>{children}
        </div></section>
    </main>;
}
