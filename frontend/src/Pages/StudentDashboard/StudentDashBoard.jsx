import { LayoutDashboard, ClipboardCheck, BookOpen, Sparkles, ReceiptText, Wallet, UserRound, MessageSquareText } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../Context/authProvider';
import WorkspaceShell from '../../Components/WorkspaceShell';

const items = [
    {label: 'Home', path: '/student/home', icon: LayoutDashboard},
    {label: 'Attendance', path: '/student/attendance', icon: ClipboardCheck},
    {label: 'Subjects', path: '/student/subjects', icon: BookOpen},
    {label: 'AI Study Support', path: '/student/study-support', icon: Sparkles},
    {label: 'Fees Detail', path: '/student/fees', icon: ReceiptText},
    {label: 'Fees Payment', path: '/student/feesPayment', icon: Wallet},
    {label: 'Support Requests', path: '/student/support-requests', icon: MessageSquareText},
    {label: 'Profile', path: '/student/profile', icon: UserRound}
];

export default function StudentDashBoard() {
    const navigate = useNavigate();
    const {logoutStudent} = useAuth();
    const handleLogout = async () => {
        try { await logoutStudent(); navigate('/dashboard'); }
        catch { console.error('Logout failed'); }
    };
    return <WorkspaceShell role="Student" items={items} onLogout={handleLogout}/>;
}
