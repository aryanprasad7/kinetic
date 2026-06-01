import { useState } from 'react';
import './App.css';
import { BottomNav } from './components/BottomNav';
import { HomePanel } from './components/HomePanel';
import { HistoryPanel } from './components/HistoryPanel';
import { ExerciseLibraryPanel } from './components/ExerciseLibraryPanel';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { ProfilePanel } from './components/ProfilePanel';
import { ActiveWorkoutSheet } from './components/ActiveWorkoutSheet';
import { RestTimerOverlay } from './components/RestTimerOverlay';
import { useWorkout } from './WorkoutContext';

function App() {
  const [currentTab, setCurrentTab] = useState<string>('home');
  const { activeWorkout } = useWorkout();

  // Render the currently selected tab panel
  const renderPanel = () => {
    switch (currentTab) {
      case 'home':
        return <HomePanel />;
      case 'history':
        return <HistoryPanel />;
      case 'exercises':
        return <ExerciseLibraryPanel />;
      case 'analytics':
        return <AnalyticsPanel />;
      case 'profile':
        return <ProfilePanel />;
      default:
        return <HomePanel />;
    }
  };

  return (
    <div className="app-container">
      {/* Rest Timer Hud Popup */}
      <RestTimerOverlay />

      {/* Main Content Area */}
      <main className="main-content">
        {renderPanel()}
      </main>

      {/* Collapsible Active Workout Session Logger (handles minimized vs maximized internally) */}
      {activeWorkout && (
        <ActiveWorkoutSheet />
      )}

      {/* Sticky Bottom Tab Bar */}
      <BottomNav currentTab={currentTab} setTab={setCurrentTab} />
    </div>
  );
}

export default App;
