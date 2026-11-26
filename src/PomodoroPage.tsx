import {PageHeading} from './components';
import PomodoroStudio from './PomodoroStudio';
import PomodoroLeaderboard from './PomodoroLeaderboard';
import FocusGuardGuide from './FocusGuardGuide';

export default function PomodoroPage(){
 return <div className="page pomodoro-page"><PageHeading eyebrow="PANDAPREP · FOCUS STUDIO" title="Pomodoro bilan o‘rgan." description="25 daqiqa diqqat, 5 daqiqa dam va haqiqiy natija."/><div className="pomodoro-page-layout"><PomodoroStudio initialExpanded/><PomodoroLeaderboard compact/></div><FocusGuardGuide/></div>;
}
