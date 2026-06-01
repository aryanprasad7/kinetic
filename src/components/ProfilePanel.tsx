import React, { useState, useEffect } from 'react';
import { useWorkout } from '../WorkoutContext';
import { Settings, Database, LogIn, Lock, User as UserIcon } from 'lucide-react';

export const ProfilePanel: React.FC = () => {
  const {
    history,
    unitPreference,
    toggleUnitPreference,
    convertKgToDisplay,
    user,
    fullName,
    username,
    isSupabaseConfigured,
    signIn,
    signUp,
    signOut,
    updateProfile
  } = useWorkout();

  // Local Form Inputs
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [signUpName, setSignUpName] = useState('');
  const [signUpUsername, setSignUpUsername] = useState('');
  
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const [isSignUpMode, setIsSignUpMode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Sync profile edits inputs with context state when loaded
  useEffect(() => {
    setEditName(fullName);
    setEditUsername(username);
  }, [fullName, username]);

  // Calculate total volume lifted
  const totalVolumeKg = history.reduce((sum, item) => {
    return sum + item.exercises.reduce((exSum, ex) => {
      return exSum + ex.sets.reduce((setSum, s) => {
        return setSum + (s.weightKg * s.reps);
      }, 0);
    }, 0);
  }, 0);

  const displayTotalVolume = Math.round(convertKgToDisplay(totalVolumeKg));

  // Find Personal Records (PR) for major lifts
  const getPR = (exerciseId: string) => {
    let maxWeightKg = 0;
    history.forEach((workout) => {
      workout.exercises.forEach((ex) => {
        if (ex.exerciseId === exerciseId) {
          ex.sets.forEach((set) => {
            if (set.weightKg > maxWeightKg) {
              maxWeightKg = set.weightKg;
            }
          });
        }
      });
    });
    return maxWeightKg > 0
      ? `${(Math.round(convertKgToDisplay(maxWeightKg) * 10) / 10).toLocaleString()} ${unitPreference}`
      : 'No data';
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!isSupabaseConfigured) {
      setAuthError('Supabase credentials missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to a .env file.');
      return;
    }

    if (!authEmail || !authPassword) return;

    setIsLoading(true);
    try {
      if (isSignUpMode) {
        if (!signUpName.trim() || !signUpUsername.trim()) {
          setAuthError('Please fill in your name and username.');
          setIsLoading(false);
          return;
        }
        const { error } = await signUp(authEmail, authPassword, signUpName.trim(), signUpUsername.trim());
        if (error) {
          setAuthError(error.message);
        } else {
          alert('Check your email for confirmation! (Or sign in directly if confirm email is disabled).');
          setIsSignUpMode(false);
        }
      } else {
        const { error } = await signIn(authEmail, authPassword);
        if (error) {
          setAuthError(error.message);
        }
      }
    } catch (err: any) {
      setAuthError(err.message || 'An error occurred during authentication.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editUsername.trim()) return;

    setIsLoading(true);
    await updateProfile(editName.trim(), editUsername.trim());
    setIsEditingProfile(false);
    setIsLoading(false);
  };

  const handlePurgeData = () => {
    if (confirm('Are you sure you want to clear all workout data, history, and custom exercises? This cannot be undone.')) {
      localStorage.clear();
      window.location.reload();
    }
  };

  return (
    <div className="animate-fade-in">
      <h1 style={{ fontSize: '28px', fontWeight: '800', letterSpacing: '-0.5px', marginBottom: '20px' }}>Profile</h1>

      {/* Cloud Authentication Card */}
      <div className="routine-card" style={{ background: 'linear-gradient(135deg, rgba(28, 28, 30, 0.9) 0%, rgba(0, 210, 255, 0.05) 100%)', border: '1px solid rgba(0, 210, 255, 0.2)' }}>
        {user ? (
          <div>
            {isEditingProfile ? (
              <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '700' }}>Edit Profile Settings</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>FULL NAME</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>USERNAME</label>
                  <input
                    type="text"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    required
                  />
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ flex: 1, padding: '8px' }}
                    onClick={() => setIsEditingProfile(false)}
                    disabled={isLoading}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ flex: 1, padding: '8px' }}
                    disabled={isLoading}
                  >
                    {isLoading ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--accent-success)' }}></div>
                    <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>Cloud Sync Active</span>
                  </div>
                  <button
                    className="btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '11px', background: 'var(--bg-input)' }}
                    onClick={() => setIsEditingProfile(true)}
                  >
                    Edit Profile
                  </button>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '14px 0' }}>
                  <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(0, 210, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-blue)' }}>
                    <UserIcon size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {fullName || 'Kinetic User'}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      @{username || 'user'} • {user.email}
                    </div>
                  </div>
                </div>

                <button
                  className="btn-secondary"
                  style={{ width: '100%', padding: '8px 12px', fontSize: '12px', border: '1px solid rgba(239, 68, 68, 0.2)', color: 'var(--accent-danger)' }}
                  onClick={signOut}
                >
                  Sign Out Account
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <LogIn size={16} color="var(--accent-blue)" />
              <h3 style={{ fontSize: '15px', fontWeight: '700' }}>
                {isSignUpMode ? 'Create Kinetic Account' : 'Connect Kinetic Cloud'}
              </h3>
            </div>
            
            {!isSupabaseConfigured ? (
              <div style={{ padding: '8px 10px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: 'var(--accent-danger)', fontSize: '11px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Lock size={12} />
                <span>Offline Fallback Mode: Create a <code>.env</code> file to enable database sync.</span>
              </div>
            ) : (
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Backup your logs and access your workout details across iOS, Android, and web.
              </p>
            )}

            {authError && (
              <div style={{ fontSize: '11px', color: 'var(--accent-danger)', background: 'rgba(239, 68, 68, 0.05)', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                {authError}
              </div>
            )}

            {/* Extra fields for sign up mode */}
            {isSignUpMode && (
              <div style={{ display: 'flex', gap: '8px' }} className="animate-slide-up">
                <input
                  type="text"
                  placeholder="Full Name"
                  value={signUpName}
                  onChange={(e) => setSignUpName(e.target.value)}
                  style={{ flex: 1, fontSize: '13px', padding: '8px' }}
                  required
                />
                <input
                  type="text"
                  placeholder="Username"
                  value={signUpUsername}
                  onChange={(e) => setSignUpUsername(e.target.value)}
                  style={{ flex: 1, fontSize: '13px', padding: '8px' }}
                  required
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="email"
                placeholder="Email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                style={{ flex: 1, fontSize: '13px', padding: '8px' }}
                disabled={!isSupabaseConfigured || isLoading}
                required
              />
              <input
                type="password"
                placeholder="Password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                style={{ flex: 1, fontSize: '13px', padding: '8px' }}
                disabled={!isSupabaseConfigured || isLoading}
                required
              />
            </div>
            
            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', padding: '10px 14px', fontSize: '13px' }}
              disabled={!isSupabaseConfigured || isLoading}
            >
              {isLoading ? 'Loading...' : isSignUpMode ? 'Register' : 'Sign In'}
            </button>

            {isSupabaseConfigured && (
              <button
                type="button"
                style={{ fontSize: '11px', color: 'var(--text-secondary)', textAlign: 'center', marginTop: '4px', textDecoration: 'underline' }}
                onClick={() => {
                  setIsSignUpMode(!isSignUpMode);
                  setAuthError(null);
                }}
              >
                {isSignUpMode ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
              </button>
            )}
          </form>
        )}
      </div>

      {/* Training Stats Card */}
      <div className="section-header">Stats Summary</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', padding: '16px', borderRadius: 'var(--border-radius-md)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>Workouts Done</span>
          <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-primary)', marginTop: '4px' }}>{history.length}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', padding: '16px', borderRadius: 'var(--border-radius-md)' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>Total Volume</span>
          <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-kinetic)', marginTop: '8px' }}>
            {displayTotalVolume.toLocaleString()} <span style={{ fontSize: '14px', fontWeight: '500' }}>{unitPreference}</span>
          </div>
        </div>
      </div>

      {/* Personal Records List */}
      <div className="section-header">Personal Records</div>
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: 'var(--border-radius-md)', padding: '4px 16px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border-glass)' }}>
          <span style={{ fontWeight: '500' }}>Bench Press (Barbell)</span>
          <span style={{ color: 'var(--accent-kinetic)', fontWeight: '700' }}>{getPR('1')}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border-glass)' }}>
          <span style={{ fontWeight: '500' }}>Squat (Barbell)</span>
          <span style={{ color: 'var(--accent-kinetic)', fontWeight: '700' }}>{getPR('2')}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0' }}>
          <span style={{ fontWeight: '500' }}>Deadlift (Barbell)</span>
          <span style={{ color: 'var(--accent-kinetic)', fontWeight: '700' }}>{getPR('3')}</span>
        </div>
      </div>

      {/* Preferences & Tools */}
      <div className="section-header">Preferences & Tools</div>
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: 'var(--border-radius-md)', overflow: 'hidden' }}>
        
        {/* Unit Toggle */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderBottom: '1px solid var(--border-glass)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Settings size={18} color="var(--text-secondary)" />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '14px', fontWeight: '500' }}>Weight Units</span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Display weight in pounds or kilograms</span>
            </div>
          </div>
          <button
            className="btn-secondary"
            onClick={toggleUnitPreference}
            style={{ padding: '6px 16px', fontSize: '12px', fontWeight: 'bold', background: 'var(--bg-input)' }}
          >
            {unitPreference.toUpperCase()}
          </button>
        </div>

        {/* Purge Local Storage */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Database size={18} color="var(--text-secondary)" />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '14px', fontWeight: '500' }}>Clear Local Data</span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Delete all history and restore seed database</span>
            </div>
          </div>
          <button
            className="btn-secondary"
            onClick={handlePurgeData}
            style={{ padding: '6px 12px', fontSize: '12px', borderColor: 'rgba(239,68,68,0.3)', color: 'var(--accent-danger)' }}
          >
            Reset App
          </button>
        </div>
      </div>

      {/* Version Details */}
      <div style={{ textAlign: 'center', padding: '24px 0', fontSize: '11px', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <span>Kinetic App v1.0.0</span>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
          <Lock size={10} /> Local Encrypted Sync Mode
        </span>
      </div>
    </div>
  );
};
