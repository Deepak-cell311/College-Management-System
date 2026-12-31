import { Link } from 'react-router';
import { GraduationCap, ShieldCheck, UsersRound, ArrowRight } from 'lucide-react';
import '../Components/auth-frame.css';

const roles=[
    {title:'Admin',description:'Manage students, faculty, courses and campus notices.',path:'/adminLogin',icon:ShieldCheck},
    {title:'Student',description:'Check your subjects, attendance, fees and study support.',path:'/studentLogin',icon:GraduationCap},
    {title:'Teacher',description:'Access your assigned classroom and record attendance.',path:'/teacherLogin',icon:UsersRound}
];
export default function Dashboard(){
    return <main className="campus-role-picker">
       <header><span className="campus-auth-icon"><GraduationCap size={28}/></span><strong>Apex Campus</strong><Link className="campus-role-home" to="/">Home</Link></header>
       <section><p className="campus-role-kicker">Secure campus portal</p><h1>Select your workspace</h1><p>Choose your registered account role to sign in, or <Link className="underline text-blue-300" to="/demo">Explore demo</Link> without an account.</p>
         <div className="campus-role-grid">{roles.map(({title,description,path,icon:Icon})=><Link className="campus-role-card" key={path} to={path}><Icon size={30} aria-hidden="true"/><h2>{title}</h2><p>{description}</p><span>Sign in <ArrowRight size={18}/></span></Link>)}</div>
       </section>
    </main>;
}
