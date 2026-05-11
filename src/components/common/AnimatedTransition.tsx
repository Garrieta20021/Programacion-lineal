/**
 * Componente para transiciones animadas entre vistas
 */

import React, { useEffect, useState } from 'react';

interface AnimatedTransitionProps {
  children: React.ReactNode;
  animation?: 'fade' | 'slide' | 'scale';
  duration?: number;
}

export const AnimatedTransition: React.FC<AnimatedTransitionProps> = ({
  children,
  animation = 'fade',
  duration = 300,
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
    return () => setIsVisible(false);
  }, [children]);

  const animationClasses = {
    fade: isVisible ? 'opacity-100' : 'opacity-0',
    slide: isVisible ? 'translate-x-0 opacity-100' : 'translate-x-4 opacity-0',
    scale: isVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0',
  };

  return (
    <div
      className={`transition-all duration-${duration} ${animationClasses[animation]}`}
      style={{ transitionDuration: `${duration}ms` }}
    >
      {children}
    </div>
  );
};

