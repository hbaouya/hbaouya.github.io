RobotRoute (module RobotRoute)
  Start : i >-> Plan
  Plan : a >-> Route
  Route : D({highway, else}, Highway, Detour)
  Highway : a{t in [2,2]s} >-> Traffic
  Traffic : D({0.7, ?}, {clear, else}, Goal, Blocked)
  Goal : M(x1, x2) >-> Arrived
  Arrived : (.)
  Blocked : M(x1, x2) >-> Stuck
  Stuck : (.)
  Detour : a{t in [5,5]s} >-> Road
  Road : D({0.95, ?}, {open, else}, Goal, Blocked)
