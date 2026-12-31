import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Bell, BookOpen, Users, GraduationCap, UserPlus } from 'lucide-react';
import { adminApi } from '../../adminApi';
import { fetchAdminStudentCount, listOrEmpty } from '../../adminDirectory';
import { Metric, NoticeBoard } from '../../Components/WorkspaceHome';

export default function AdminHome() {
    const [data, setData] = useState(null);
    useEffect(() => {
        let active = true;
        const getList = async (path, empty) => {
            const response = await adminApi.get(path);
            return listOrEmpty(response.data, empty);
        };
        Promise.allSettled([
            fetchAdminStudentCount(adminApi), getList('/Teacher/Teachers','No teachers found'),
            getList('/Sclass/SclassList','No sclasses found'), getList('/Notice/NoticeList','No notices found')
        ]).then(results => { if (active) setData(results); });
        return () => { active = false; };
    }, []);
    const result = index => data?.[index]?.status === 'fulfilled' ? data[index].value : null;
    return <div className="workspace-home">
        <section className="workspace-welcome">
            <p className="workspace-eyebrow">Administration</p>
            <h1 className="workspace-title">Dashboard Overview</h1>
            <p className="workspace-description">Manage enrolment, faculty and academic records from one workspace.</p>
            <div className="workspace-actions">
                <Link className="workspace-action" to="/StudentRegistration"><UserPlus size={18}/>Enroll student</Link>
                <Link className="workspace-action" to="/teacherRegister"><UserPlus size={18}/>Enroll teacher</Link>
            </div>
        </section>
        {data?.some(item=>item.status==='rejected') && <p role="alert" className="text-rose-200 text-sm">Some totals are unavailable. Reload to try again.</p>}
        <section className="workspace-metrics" aria-label="Campus metrics">
            <Metric icon={GraduationCap} label="Total Students" value={result(0)} detail="Registered students"/>
            <Metric icon={Users} label="Total Teachers" value={result(1)?.length} detail="Registered faculty"/>
            <Metric icon={BookOpen} label="Total Courses" value={result(2)?.length} detail="Configured courses"/>
        </section>
        <NoticeBoard notices={result(3)} loading={!data} failed={data && !result(3)} action={<Link className="workspace-action" to="/admin/notices"><Bell size={17}/>Manage notices</Link>}/>
    </div>;
}
