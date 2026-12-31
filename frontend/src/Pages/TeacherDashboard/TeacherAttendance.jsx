import { teacherApi as axios } from "../../memberApi";
import React, { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-toastify';

const TeacherAttendance = () => {
    const [studentData, setStudentData] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [subjectId, setSubjectId] = useState(null);
    const [classId, setClassId] = useState(null);


    const teacherId = JSON.parse(localStorage.getItem('Teacher'))?._id;

    const getTeacherDetail = useCallback(async () => {
        try {
            const response = await axios.get(`/Teacher/Teacher/${teacherId}`)
            if (response.data) {
                const teacherSubject = response.data.teachSubject?._id;
                const teacherClassId = response.data.teachSclass?._id;

                setSubjectId(teacherSubject)
                setClassId(teacherClassId);
            } else {
                toast.warning("Something went wrong")
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Unable to load assigned class");
        }
    }, [teacherId]);


    const fetchStudentData = useCallback(async () => {
        if (!classId) return; // Only proceed if classId is set
        try {
            const response = await axios.get(`/Student/ClassStudents/${classId}`);
            if (Array.isArray(response.data)) {
                const formattedStudents = response.data.map((student) => ({
                    _id: student._id,
                    rollNum: student.rollNum,
                    name: student.name,
                    present: false,
                    attendance: student.attendance
                }));
                setStudentData(formattedStudents);
            } else {
                toast.info(response.data.message);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Unable to load assigned class");
        }
    }, [classId]);

    useEffect(() => {
        getTeacherDetail()
        // fetchStudentData();
    }, [getTeacherDetail]);

    useEffect(() => {
        if (classId) {
            fetchStudentData();
        }
    }, [classId, fetchStudentData]);

    const handleAttendanceChange = (id) => {
        setStudentData((prevData) =>
            prevData.map((student) => student._id === id ? { ...student, present: !student.present } : student)
        );
    };

    const handleSelectAll = (selected) => {
        setStudentData((prevData) => prevData.map((student) => ({ ...student, present: selected })));
    };

    const handleSubmit = async () => {
        if (!studentData.length || !subjectId) {
            toast.warning("An assigned subject and students are required.");
            return;
        }

        try {
            setIsSubmitting(true);
            const attendanceData = studentData.map(student => ({
                studentId: student._id,
                studentName: student.name,
                status: student.present ? "Present" : "Absent",
                date: new Date().toISOString(),
                subjectId: subjectId,
            }));

            const response = await axios.put(`/Student/StudentAttendances`, {
                attendanceData,
                subjectId: subjectId,
            });

            if (!response.data.success) throw new Error("Attendance was not confirmed");
            toast.success("Attendance submitted successfully!");
            await fetchStudentData();
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to submit attendance");
        } finally {
            setIsSubmitting(false);
        }
    };




    const presentCount=studentData.filter(student=>student.present).length;
    return <section className="workspace-home">
        <header className="workspace-welcome">
            <p className="workspace-eyebrow">Assigned classroom</p>
            <h1 className="workspace-title">Student Attendance</h1>
            <p className="workspace-description">Review the assigned roster before submitting attendance for today.</p>
            <div className="workspace-actions">
                <button className="workspace-action" type="button" disabled={isSubmitting||!studentData.length} onClick={()=>handleSelectAll(true)}>Mark All Present</button>
                <button className="workspace-action" type="button" disabled={isSubmitting||!studentData.length} onClick={()=>handleSelectAll(false)}>Mark All Absent</button>
            </div>
        </header>
        <section className="workspace-card">
            <div className="workspace-card-head"><h2>Class roster</h2><p aria-live="polite" className="workspace-description">{presentCount} present · {studentData.length-presentCount} absent</p></div>
            {!studentData.length?<p className="workspace-description">No assigned students loaded.</p>:<ul className="workspace-roster">
                {studentData.map(student=><li key={student._id} className="workspace-roster-row">
                    <div><strong>{student.name || 'N/A'}</strong><small>Roll no. {student.rollNum ?? 'N/A'}</small></div>
                    <label className="workspace-roster-check" data-present={student.present}>
                        <input type="checkbox" checked={student.present} onChange={()=>handleAttendanceChange(student._id)} disabled={isSubmitting} aria-label={`Mark ${student.name} present`}/>
                        {student.present?'Present':'Absent'}
                    </label>
                </li>)}
            </ul>}
            <button className="workspace-action mt-4" onClick={handleSubmit} disabled={isSubmitting||!studentData.length}>{isSubmitting?'Submitting…':'Submit Attendance'}</button>
        </section>
    </section>;
};

export default TeacherAttendance;
