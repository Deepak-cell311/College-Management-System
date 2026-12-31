import { LayoutDashboard, ClipboardCheck, CalendarDays, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../Context/authProvider';
import WorkspaceShell from '../../Components/WorkspaceShell';

const items = [
    {label: 'Home', path: '/teacher/home', icon: LayoutDashboard},
    {label: 'Attendance', path: '/teacher/attendance', icon: ClipboardCheck},
    {label: 'Schedule', path: '/teacher/subjects', icon: CalendarDays},
    {label: 'Profile', path: '/teacher/profile', icon: UserRound}
];

export default function TeacherDashboard() {
    const navigate = useNavigate();
    const {logOutTeacher} = useAuth();
    const handleLogout = async () => {
        try { await logOutTeacher(); navigate('/dashboard'); }
        catch { console.error('Logout failed'); }
    };
    return <WorkspaceShell role="Teacher" items={items} onLogout={handleLogout}/>;
}
