import React, { useEffect } from 'react';
import { useNavigate } from 'react-router'
import AuthFrame from '../../Components/AuthFrame';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useDispatch, useSelector } from 'react-redux';
import { adminLogin, clearError } from '../../Redux/admin/adminSlice';

const AdminForm = () => {

  const navigate = useNavigate()
  const dispatch = useDispatch();
  const { loading, error, isAuthenticated, profile } = useSelector(state => state.admin);

  const {
  register,
  handleSubmit
} = useForm();

  useEffect(() => {
    if (isAuthenticated) {
      if (profile) {
        // Verify if profile indicates admin - though slice handles it implies success
        navigate("/admin/home");
      }
    }

    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [isAuthenticated, error, navigate, dispatch, profile]);

  const handleOnSubmitAdmin = (data) => {
    dispatch(adminLogin({
      email: data.email,
      password: data.password
    }));
  }

  const onError = (errors) => {
    Object.values(errors).forEach(error => (
      toast.error(error.message)
    ))
  }

  return <AuthFrame title="Admin Login" description="Sign in to manage your college workspace.">
    <form onSubmit={handleSubmit(handleOnSubmitAdmin, onError)}>
      <label htmlFor="adminName">Admin Name</label>
      <input {...register('adminName', {required: "Admin Name is required"})} id="adminName" type="text" autoComplete="name" required />
      <label htmlFor="email">Admin Email</label>
      <input {...register('email', {required: "Admin Email is required"})} id="email" type="email" autoComplete="username" required />
      <label htmlFor="password">Password</label>
      <input {...register('password', {required: "Password is required"})} id="password" type="password" autoComplete="current-password" required />
      <button type="submit" disabled={loading}>{loading ? "Signing in…" : "Admin Login"}</button>
    </form>
  </AuthFrame>;
};

export default AdminForm
