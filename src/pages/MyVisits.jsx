/**
 * @file MyVisits.jsx
 * @description Route entry for technician visits.
 */
import { MyVisits as MyVisitsFeature } from "../components/visits/Visits.jsx";
import { useLocation } from "react-router-dom";

/** Renders the technician visit screen. */
const MyVisits = () => {
  const location = useLocation();
  return <MyVisitsFeature history={location.pathname === "/technician/history"} />;
};

export default MyVisits;
