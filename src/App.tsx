import { useGameStore } from "./store/gameStore";
import { PlayingScreen } from "./ui/PlayingScreen";
import { QuizScreen } from "./ui/screens/QuizScreen";
import { RecapScreen } from "./ui/screens/RecapScreen";
import { TitleScreen } from "./ui/screens/TitleScreen";

export function App() {
  const phase = useGameStore((s) => s.phase);
  switch (phase) {
    case "title":
      return <TitleScreen />;
    case "preQuiz":
      return <QuizScreen kind="pre" />;
    case "playing":
      return <PlayingScreen />;
    case "postQuiz":
      return <QuizScreen kind="post" />;
    case "recap":
      return <RecapScreen />;
  }
}
