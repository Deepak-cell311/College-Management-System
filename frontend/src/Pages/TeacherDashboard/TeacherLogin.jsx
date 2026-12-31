import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import AuthFrame from '../../Components/AuthFrame';
import { useForm } from 'react-hook-form';
import { MEMBER_KEYS, teacherApi as axios } from "../../memberApi";
import { toast } from 'react-toastify';

const TeacherLogin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const {
  register,
  handleSubmit
} = useForm();

  const handleOnSubmit = async (data) => {
    try {
      setLoading(true);
      const response = await axios.post("/Teacher/TeacherLogin", {
        name: data.name,
        email: data.email,
        password: data.password,
      });
      const user = response.data?.teacher;
      if (user?._id && response.data.token) {
        sessionStorage.setItem(MEMBER_KEYS.Teacher, response.data.token);
        localStorage.setItem("Teacher", JSON.stringify(user));
        toast.success(`Login successful.`);
        navigate("/teacher");
      } else {
        toast.error(response.data.message || "Login failed. Please check your credentials.");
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
  return <AuthFrame title="Teacher Login" description="Sign in to your assigned faculty workspace.">
    <form onSubmit={handleSubmit(handleOnSubmit, onError)}>
      <label htmlFor="name">Teacher Name</label>
      <input {...register('name', {required: "Teacher Name is required"})} id="name" type="text" autoComplete="name" required />
      <label htmlFor="email">Teacher Email</label>
      <input {...register('email', {required: "Teacher Email is required"})} id="email" type="email" autoComplete="username" required />
      <label htmlFor="password">Password</label>
      <input {...register('password', {required: "Password is required"})} id="password" type="password" autoComplete="current-password" required />
      <button type="submit" disabled={loading}>{loading ? "Signing in…" : "Login"}</button>
      <p className="text-sm text-slate-300">Accounts are created by the college administrator.</p>
    </form>
  </AuthFrame>;
};

export default TeacherLogin;
