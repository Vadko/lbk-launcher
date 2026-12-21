import { useGamepadModeStore } from '../../store/useGamepadModeStore';

interface PageScrollProps {
  children: React.ReactNode;
}

// The scrolling column of a page in the main area, which the gamepad scrolls as main content
export function PageScroll({ children }: PageScrollProps) {
  const isGamepadMode = useGamepadModeStore((state) => state.isGamepadMode);

  return (
    <div
      data-gamepad-main-content
      className={`flex-1 grid grid-cols-1 justify-items-center items-start px-8 ${isGamepadMode ? 'py-4' : ''} overflow-y-auto justify-center custom-scrollbar`}
    >
      {children}
    </div>
  );
}
