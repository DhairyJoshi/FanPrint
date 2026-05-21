import { useEffect } from 'react';

interface OnboardingQuizProps {
  onComplete: (dna: {
    tactics: number;
    players: number;
    controversy: number;
    comedy: number;
    fantasy: number;
    narrative: number;
    intensity: number;
    freshness_tolerance: number;
  }) => void;
}

export const OnboardingQuiz: React.FC<OnboardingQuizProps> = ({ onComplete }) => {
  useEffect(() => {
    // Immediately complete the onboarding with default neutral weights
    onComplete({
      tactics: 0.5,
      players: 0.5,
      controversy: 0.5,
      comedy: 0.5,
      fantasy: 0.5,
      narrative: 0.5,
      intensity: 0.5,
      freshness_tolerance: 0.5
    });
  }, [onComplete]);

  return null;
};
