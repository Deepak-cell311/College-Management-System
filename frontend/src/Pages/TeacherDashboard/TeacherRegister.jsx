import AuthFrame from '../../Components/AuthFrame';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { adminApi as axios } from "../../adminApi";
import { toast } from 'react-toastify';
import { Asterisk } from 'lucide-react';
import {newPasswordValidation} from "../../credentialPolicy";

const TeacherRegister = () => {
  const navigate = useNavigate();
  const { register, handleSubmit } = useForm();
  const [course, setCourse] = useState([])
  const [loading, setLoading] = useState(false)

  const handleOnSubmit = async (data) => {

    try {
      setLoading(true)
      const response = await axios.post("/Teacher/TeacherReg", {
        name: data.name,
        email: data.email,
        teacherSubject: data.teacherSubject,
        teacherSclass: data.teacherSclass,
        password: data.password,
      });


      if (response.data?._id) {
        toast.success('Registration successful.');
        navigate("/admin/home");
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
      setLoading(false)
    }
  };


  const getCourse = async () => {
    try {
      const response = await axios.get(`/Sclass/SclassList`)

      if (response.status === 200 || response.status === 201) {
        setCourse(Array.isArray(response.data) ? response.data : [])
      }
    } catch (error) {
      toast.error("Unable to load courses")
    }
  }

  const onError = (errors) => {
    Object.values(errors).forEach(error => toast.error(error.message));
  };

  useEffect(() => {
    getCourse()
  }, [])

  return <AuthFrame title="Teacher Registration" description="Create a registered teacher account and assign an approved course." returnTo="/admin/home">
    <form onSubmit={handleSubmit(handleOnSubmit, onError)} >
            <div className='grid gap-2'>
              <label htmlFor="name">Teacher Name <span><Asterisk color="#ff0000" className='size-4' /></span></label>
              <input
                {...register('name', {
                  required: "Teacher Name is required",
                  minLength: { value: 2, message: "Student Name must be at least 2 characters" }
                })}
                type="text"
                name='name'
                id='name'
                placeholder='Teacher Name'
                />

              <label htmlFor="email">Teacher Email <span><Asterisk color="#ff0000" className='size-4' /></span></label>
              <input
                {...register('email', {
                  required: "Email is required",

                })}
                type="email"
                name='email'
                id='email'
                placeholder='Enter Your Email'
                />

              <label htmlFor="teacherSclass">Course <span><Asterisk color="#ff0000" className='size-4' /></span></label>
              {/* <input
                {...register('teacherSclass', {
                  required: "Course is required",
                  minLength: { value: 2, message: "Course must be minimum 2 characters long" }
                })}
                type="text"
                name='teacherSclass'
                id='teacherSclass'
                placeholder='Course'
                /> */}

                <select {...register('teacherSclass', {
                    required: "Select your course",
                    minLength: { value: 2, message: "Course must be minimum 2 characters long" }
                  })} name="teacherSclass" id="teacherSclass">
                <option value="">Select Your Course</option>
                {course.map((course) => (
                  <option
                    key={course._id}
                    value={course.sclassName}

                  >{course.sclassName}</option>
                ))}
              </select>


              <label htmlFor="teacherSubject">Subject <span><Asterisk color="#ff0000" className='size-4' /></span></label>
              <input
                {...register('teacherSubject', {
                  required: "Subject is required",
                  minLength: { value: 2, message: "Subject must be minimum 2 characters long" }
                })}
                type="text"
                name='teacherSubject'
                id='teacherSubject'
                placeholder='Subject'
                />


              <label htmlFor="password">Password <span><Asterisk color="#ff0000" className='size-4' /></span></label>
              <input
                {...register('password', {
                  required: "Password is required",
                  validate: newPasswordValidation
                })}
                type="password" autoComplete="new-password"
                name='password'
                id='password'
                placeholder='Password'
                />
            </div>

            <button disabled={loading}>{loading ? "Registering..." : "Register"}</button>
            <Link to="/admin/home">Return to admin workspace</Link>
          </form>
  </AuthFrame>;
};

export default TeacherRegister;
