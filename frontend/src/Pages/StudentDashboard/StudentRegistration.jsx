import AuthFrame from '../../Components/AuthFrame';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { adminApi as axios } from "../../adminApi";
import { toast } from 'react-toastify';
import { Asterisk } from 'lucide-react';
import {newPasswordValidation} from "../../credentialPolicy";

const StudentRegistration = () => {
  const navigate = useNavigate();
  const { register, handleSubmit } = useForm();
  const [course, setCourse] = useState([])
  const [loading, setLoading] = useState(false)

  const handleOnSubmit = async (data) => {


    try {
      setLoading(true)
      const response = await axios.post("/Student/StudentReg", {
        name: data.name,
        rollNum: data.rollNum,
        password: data.password,
        course: data.course,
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
  return <AuthFrame title="Student Registration" description="Create a registered student account and assign an approved course." returnTo="/admin/home">
    <form onSubmit={handleSubmit(handleOnSubmit, onError)} >
            <div className='grid gap-2'>
              <label htmlFor="name">Student Name <span><Asterisk color="#ff0000" className='size-4' /></span></label>
              <input
                {...register('name', {
                  required: "Student Name is required",
                  minLength: { value: 2, message: "Student Name must be at least 2 characters" }
                })}
                type="text"
                name='name'
                id='name'
                placeholder='Student Name'
                />

              <label htmlFor="rollNum">Student Roll Number <span><Asterisk color="#ff0000" className='size-4' /></span></label>
              <input
                {...register('rollNum', {
                  required: "Roll Number is required",
                  // pattern: { value: /^[0-14]+$/, message: "Invalid roll number" }
                })}
                type="number"
                name='rollNum'
                id='rollNum'
                placeholder='Enter Your Roll Number'
                />

              <label htmlFor="course">Course <span><Asterisk color="#ff0000" className='size-4' /></span></label>
              {/* <input
                {...register('course', {
                  required: "course is required",
                  minLength: { value: 2, message: "Course must be minimum 2 characters long" }
                })}
                type="text"
                name='course'
                id='course'
                placeholder='Course'
                /> */}

              <select {...register('course', {
                    required: "Select your course",
                    minLength: { value: 2, message: "Course must be minimum 2 characters long" }
                  })} name="course" id="course">
                <option value="">Select Your Course</option>
                {course.map((course) => (
                  <option
                    key={course._id}
                    value={course.sclassName}

                  >{course.sclassName}</option>
                ))}
              </select>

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

export default StudentRegistration;
