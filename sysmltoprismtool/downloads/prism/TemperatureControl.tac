TemperatureControl (module TemperatureControl)
  Start : i >-> Measure
  Measure : a{t in [0.001,0.003]s} >-> Adjust
  Adjust : a ^ Calibrate >-> Compare
  Compare : a >-> TooHot
  TooHot : D({level > 9, else}, Alarm, Idle)
  Alarm : a >-> End
  End : M(x1, x2) >-> Final
  Final : (.)
  Idle : a >-> End

Calibrate (module Calibrate)
  Initial : i >-> raw_in
  raw_in : a >-> Drift
  Drift : D({?, 0.1}, {else, drifting}, Correct, CorrectDrift)
  Correct : a{t in [0.001,0.002]s} >-> Result
  Result : M(x1, x2) >-> calibrated_out
  calibrated_out : a >-> Calibrate_end
  Calibrate_end : (.)
  CorrectDrift : a{t in [0.004,0.006]s} >-> Result
