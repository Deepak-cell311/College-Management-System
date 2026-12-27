import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { adminApi as axios, ADMIN_TOKEN_KEY, clearAdminSession } from "../../adminApi";

const initialState = {
    // Auth state
    username: null,
    token: null,
    isAuthenticated: false,

    // Data state
    courses: [],
    subjects: [],
    teachers: [],
    students: [],
    notices: [],
    profile: [],

    selectedCourseId: null,
    selectedSubjectId: null,
    selectedTeacherId: null,

    loading: false,
    error: null
};

// Async Thunk for Admin Login
export const adminLogin = createAsyncThunk(
    "admin/login",
    async (credentials, { rejectWithValue }) => {
        try {
            const response = await axios.post("/Admin/AdminLogin", credentials);
            if (!response.data?.admin?._id || !response.data?.token) {
                return rejectWithValue("Invalid sign-in response");
            }
            sessionStorage.setItem(ADMIN_TOKEN_KEY, response.data.token);
            localStorage.setItem("Admin", JSON.stringify(response.data.admin));
            return response.data;
        } catch (error) {
            if (error.response && error.response.data.message) {
                return rejectWithValue(error.response.data.message);
            } else {
                return rejectWithValue(error.message);
            }
        }
    }
);

const adminSlice = createSlice({
    name: "admin",
    initialState,
    reducers: {
        // Synchronous reducers if needed
        logout: (state) => {
            state.username = null;
            state.token = null;
            state.isAuthenticated = false;
            state.profile = [];
            clearAdminSession();
        },
        clearError: (state) => {
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder
            // Login Pending
            .addCase(adminLogin.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            // Login Fulfilled
            .addCase(adminLogin.fulfilled, (state, action) => {
                state.loading = false;
                state.isAuthenticated = true;
                state.profile = action.payload.admin;
                state.username = action.payload.admin.name;
                state.token = action.payload.token;
            })
            // Login Rejected
            .addCase(adminLogin.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
                state.isAuthenticated = false;
            });
    }
});

export const { logout, clearError } = adminSlice.actions;

export default adminSlice.reducer;