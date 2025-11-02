import React, { useState } from 'react';
import { signInAnonymously, signOut } from 'firebase/auth';
import { auth } from '../config/firebase';
import './Auth.css';

const Auth = () => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const signInAsGuest = async () => {
    setIsLoading(true);
    try {
      const userCredential = await signInAnonymously(auth);
      setUser({
        uid: userCredential.user.uid,
        isAnonymous: userCredential.user.isAnonymous,
      });
    } catch (error) {
      console.error('Error signing in:', error);
      alert('Failed to sign in. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    setIsLoading(true);
    try {
      await signOut(auth);
      setUser(null);
    } catch (error) {
      console.error('Error signing out:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Listen to auth state changes
  React.useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        setUser({ uid: user.uid, isAnonymous: user.isAnonymous });
      } else {
        setUser(null);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="auth-container">
      {!user ? (
        <button className="sign-in-btn" onClick={signInAsGuest} disabled={isLoading}>
          {isLoading ? 'Signing in...' : 'Sign In'}
        </button>
      ) : (
        <div className="user-info">
          <span className="user-status">
            Signed in as {user.isAnonymous ? 'Guest' : 'User'}
          </span>
          <button className="sign-out-btn" onClick={handleSignOut} disabled={isLoading}>
            {isLoading ? 'Signing out...' : 'Sign Out'}
          </button>
        </div>
      )}
    </div>
  );
};

export default Auth;
