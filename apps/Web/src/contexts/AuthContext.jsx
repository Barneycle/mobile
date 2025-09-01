import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase, UserService } from '@ganapp/shared';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasFetchedUser = useRef(false);

  // Get initial session
  useEffect(() => {
    const getInitialSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          setError(error.message);
        } else if (session) {
          // Fetch additional user data from our users table
          const userData = await UserService.getCurrentUser();
          setUser(userData);
          hasFetchedUser.current = true;
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    getInitialSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session) {
          // Fetch additional user data from our users table
          const userData = await UserService.getCurrentUser();
          setUser(userData);
          setError(null);
          hasFetchedUser.current = true;
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setError(null);
          hasFetchedUser.current = false;
        }
        
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // Get redirect path based on user role only
  const getRedirectPath = (user) => {
    if (!user) return '/';
    
    // Only use the role field for redirection
    if (user.role === 'admin') {
      return '/admin';
    } else if (user.role === 'organizer') {
      return '/organizer';
    } else if (user.role === 'participant') {
      return '/participants';
    }
    
    // If no role is set, default to home
    return '/';
  };

  // Sign in function with email
  const signIn = async (email, password) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await UserService.signIn(email, password);
      
      if (result.user) {
        setUser(result.user);
        setLoading(false);
        const redirectPath = getRedirectPath(result.user);
        return { success: true, user: result.user, redirectPath };
      } else {
        setError(result.error);
        setLoading(false);
        return { success: false, error: result.error };
      }
    } catch (error) {
      setError('An unexpected error occurred');
      setLoading(false);
      return { success: false, error: 'An unexpected error occurred' };
    }
  };

  // Sign up function
  const signUp = async (email, password, userData) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await UserService.signUp(email, password, userData);
      
      if (result.user) {
        setUser(result.user);
        setLoading(false);
        return { success: true, user: result.user, message: result.message };
      } else {
        setError(result.error);
        setLoading(false);
        return { success: false, error: result.error };
      }
    } catch (error) {
      setError('An unexpected error occurred');
      setLoading(false);
      return { success: false, error: 'An unexpected error occurred' };
    }
  };

  // Sign out function
  const signOut = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Clear user state first
      setUser(null);
      hasFetchedUser.current = false;
      
      // Sign out from Supabase with timeout
      const signOutPromise = UserService.signOut();
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('SignOut timeout after 10 seconds')), 10000)
      );
      
      let result;
      try {
        result = await Promise.race([signOutPromise, timeoutPromise]);
      } catch (timeoutError) {
        result = { error: 'SignOut timed out' };
      }
      
      if (result.error) {
        setError(result.error);
        setLoading(false);
        return { success: false, error: result.error };
      }

      return { success: true };
    } catch (err) {
      const errorMessage = err.message || 'An unexpected error occurred';
      setError(errorMessage);
      setLoading(false);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Clear error function
  const clearError = () => {
    setError(null);
  };

  // Get current user function
  const getCurrentUser = () => {
    return user;
  };

  const value = {
    user,
    loading,
    error,
    signIn,
    signUp,
    signOut,
    clearError,
    getCurrentUser,
    getRedirectPath,
    isAuthenticated: !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

