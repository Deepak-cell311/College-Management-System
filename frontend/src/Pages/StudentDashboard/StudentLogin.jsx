import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import AuthFrame from '../../Components/AuthFrame';
import { useForm } from 'react-hook-form';
import { MEMBER_KEYS, studentApi as axios } from "../../memberApi";
import { toast } from 'react-toastify';

const StudentLogin = () => {
  const navigate = useNavigate();
  const {
  register,
  handleSubmit
} = useForm();
  const [loading, setLoading] = useState(false);

  const handleOnSubmit = async (data) => {
    try {
      setLoading(true);
      const response = await axios.post("/Student/StudentLogin", {
        name: data.name,
        rollNum: data.rollNum,
        password: data.password,
      });
      const user = response.data?.student;
      if (user?._id && response.data.token) {
        sessionStorage.setItem(MEMBER_KEYS.Student, response.data.token);
        localStorage.setItem("Student", JSON.stringify(user));
        toast.success(`Login successful.`);
        navigate("/student");
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      if (error.response) {
        toast.error(error.response.data.message);
      } else {
        toast.error("An error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const onError = (errors) => {
    Object.values(errors).forEach(error => toast.error(error.message));
  };
  return <AuthFrame title="Student Login" description="Sign in with your registered student account.">
    <form onSubmit={handleSubmit(handleOnSubmit, onError)}>
      <label htmlFor="name">Student Name</label>
      <input {...register('name', {required: "Student Name is required"})} id="name" type="text" autoComplete="name" required />
      <label htmlFor="rollNum">Student Roll Number</label>
      <input {...register('rollNum', {required: "Student Roll Number is required", pattern: {value: /^[0-9]+$/, message: "Invalid roll number"}})} id="rollNum" type="text" autoComplete="username" inputMode="numeric" required />
      <label htmlFor="password">Password</label>
      <input {...register('password', {required: "Password is required"})} id="password" type="password" autoComplete="current-password" required />
      <button type="submit" disabled={loading}>{loading ? "Signing in…" : "Login"}</button>
      <p className="text-sm text-slate-300">Accounts are created by the college administrator.</p>
    </form>
  </AuthFrame>;
};

export default StudentLogin;
