import { LayoutDashboard, BookOpen, LibraryBig, Users, GraduationCap, Bell, UserRound, MessageSquareText } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../Context/authProvider';
import { useDispatch } from 'react-redux';
import { logout } from '../../Redux/admin/adminSlice';
import WorkspaceShell from '../../Components/WorkspaceShell';

const items = [
    {label: 'Home', path: '/admin/home', icon: LayoutDashboard},
    {label: 'Courses', path: '/admin/courses', icon: BookOpen},
    {label: 'Subjects', path: '/admin/subjects', icon: LibraryBig},
    {label: 'Teachers', path: '/admin/teachers', icon: Users},
    {label: 'Students', path: '/admin/adminStudent', icon: GraduationCap},
    {label: 'Notices', path: '/admin/notices', icon: Bell},
    {label: 'Support Desk', path: '/admin/support-requests', icon: MessageSquareText},
    {label: 'Profile', path: '/admin/profile', icon: UserRound}
];

export default function AdminDashBoard() {
    const navigate = useNavigate();
    const {logOut} = useAuth();
    const dispatch = useDispatch();
    const handleLogout = async () => {
        try { dispatch(logout()); await logOut(); navigate('/dashboard'); }
        catch { console.error('Logout failed'); }
    };
    return <WorkspaceShell role="Admin" items={items} onLogout={handleLogout}/>;
}
