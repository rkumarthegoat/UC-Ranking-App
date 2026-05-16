import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { API_BASE_URL } from '../../constants/api';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  campus: string;
  major: string;
  majorCategory: string;
  graduationYear: number;
  rankPoints: number;
  rankTier: string;
  wins: number;
  losses: number;
  currentStreak: number;
  bestStreak: number;
  totalGamesPlayed: number;
  winRate: number;
  isVerified: boolean;
  lastPlayedAt?: string;
}

interface AuthState {
  user: UserProfile | null;
  firebaseToken: string | null;
  isLoading: boolean;
  error: string | null;
  isInitialized: boolean;
}

const initialState: AuthState = {
  user: null,
  firebaseToken: null,
  isLoading: false,
  error: null,
  isInitialized: false,
};

export const fetchProfile = createAsyncThunk(
  'auth/fetchProfile',
  async (token: string, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      const data = await res.json();
      return data.user as UserProfile;
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/register',
  async (payload: {
    firebaseToken: string;
    displayName: string;
    campus: string;
    major: string;
    graduationYear: number;
    photoUrl?: string;
  }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      return data.user as UserProfile;
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setToken: (state, action: PayloadAction<string | null>) => {
      state.firebaseToken = action.payload;
    },
    setInitialized: (state) => {
      state.isInitialized = true;
    },
    logout: (state) => {
      state.user = null;
      state.firebaseToken = null;
      state.error = null;
    },
    updateUser: (state, action: PayloadAction<Partial<UserProfile>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProfile.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.isInitialized = true;
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.isInitialized = true;
      })
      .addCase(registerUser.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setToken, setInitialized, logout, updateUser, clearError } = authSlice.actions;
export default authSlice.reducer;
