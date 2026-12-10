import { useState } from 'react';
import { LaunchScreen } from './components/LaunchScreen';
import { MainWorkspace } from './components/MainWorkspace';
import { SetupScreen } from './components/SetupScreen';
import { WindowShell } from './components/WindowShell';
import type { AppStage, FixMode } from './engine/types';

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [stage, setStage] = useState<AppStage>(autostart ? 'workspace' : 'launch');
  const [isLaptopOpen, setIsLaptopOpen] = useState(false);
  const [fixMode, setFixMode] = useState<FixMode>('auto');

  const handleResetToLaunch = () => {
    setIsLaptopOpen(false);
    setStage('launch');
  };

  return (
    <WindowShell onResetToLaunch={handleResetToLaunch}>
      {stage === 'launch' && (
        <LaunchScreen
          isLaptopOpen={isLaptopOpen}
          fixMode={fixMode}
          onLaunchClick={() => setIsLaptopOpen(true)}
          onCancelWatch={() => setIsLaptopOpen(false)}
          onAllowWatch={() => setStage('setup')}
          onToggleFixMode={setFixMode}
        />
      )}

      {stage === 'setup' && (
        <SetupScreen onComplete={() => setStage('workspace')} />
      )}

      {stage === 'workspace' && (
        <MainWorkspace fixMode={fixMode} onChangeFixMode={setFixMode} />
      )}
    </WindowShell>
  );
}
