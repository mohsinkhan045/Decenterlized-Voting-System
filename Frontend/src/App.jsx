import { Switch } from "react-router-dom";
import { Route } from "react-router-dom";
import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import Contact from "./components/Contact/Contact";
import HeroSection from "./components/Section/Section";
import Candidate from "./components/Candidates/Candidates";
import Voters from "./components/Votes/Votes";
import { Redirect } from "react-router-dom/cjs/react-router-dom.min";
import Login from "./components/Login/Login";
import ForgotPassword from "./components/Login/ForgotPassword";
import VerifyOtp from "./components/Login/VerifyOtp";
import ResetPassword from "./components/Login/ResetPassword";
import AdminPortal from "./components/Portals/AdminPortal";
import VoterPortal from "./components/Portals/VoterPortal";
import CandidatePortal from "./components/Portals/CandidatePortal";

const App = () => {
  return (
    <>
      <Navbar />
      <Switch>
        <Route path="/" exact component={HeroSection} />
        <Route path="/candidates" exact component={Candidate} />
        <Route path="/votes" exact component={Voters} />
        <Route path="/footer" exact component={Contact} />
        <Route path="/login" exact component={Login} />
        <Route path="/forgot-password" exact component={ForgotPassword} />
        <Route path="/verify-otp" exact component={VerifyOtp} />
        <Route path="/reset-password" exact component={ResetPassword} />
        <Route path="/admin-portal" exact component={AdminPortal} />
        <Route path="/voter-portal" exact component={VoterPortal} />
        <Route path="/candidate-portal" exact component={CandidatePortal} />
        <Redirect to="/" />
      </Switch>
      <Footer />
    </>
  );
};

export default App;
