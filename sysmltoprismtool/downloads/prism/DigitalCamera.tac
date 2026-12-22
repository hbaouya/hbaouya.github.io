DigitalCamera (module DigitalCamera)
  Initial : i >-> TurnOn
  TurnOn : a{t in [2,2]s} >-> Fork1
  Fork1 : F(AutoFocus, DetLight, D3)
  AutoFocus : a{t in [1,2]s} >-> D1
  D1 : D({0.2, ?}, {memFull=true, false}, M1, J2)
  M1 : M(x1, x2) >-> Final
  Final : (.)
  J2 : J(x1, x2) >-> M3
  M3 : M(x1, x2) >-> TakePicture
  TakePicture : a >-> WriteMem
  WriteMem : a{t in [2,3]s} >-> M1
  DetLight : a{t in [0,1]s} >-> D2
  D2 : D({0.4, ?}, {sunny=true, false}, J2, J1)
  J1 : J(x1, x2) >-> Fork2
  Fork2 : F(M3, Flash)
  Flash : a >-> FinalFlow
  FinalFlow : (x)
  D3 : D({0.3, ?}, {charged=true, false}, M2, ChargeFlash)
  M2 : M(x1, x2) >-> J1
  ChargeFlash : a{t in [2,4]s} >-> M2
