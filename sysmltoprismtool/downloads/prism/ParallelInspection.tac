ParallelInspection (module ParallelInspection)
  Start : i >-> InspectAll
  InspectAll : R ^ InspectAll_body(size=3) >-> Final
  Final : (.)

InspectAll_body (module InspectAll_body_1)
  Initial : i >-> InspectAll_body_fork
  InspectAll_body_fork : F(NeedsDeepCheck, part_in)
  NeedsDeepCheck : D({?, 0.2}, {else, deep}, QuickCheck, DeepCheck)
  QuickCheck : a{t in [1,1]s} >-> Checked
  Checked : M(x1, x2) >-> Grade_join
  Grade_join : J(x1, x2) >-> Grade
  Grade : a >-> grade_out
  grade_out : a >-> InspectAll_body_end
  InspectAll_body_end : (.)
  DeepCheck : a{t in [3,3]s} >-> Checked
  part_in : a >-> Grade_join

InspectAll_body (module InspectAll_body_2)
  Initial_2 : i >-> InspectAll_body_fork_2
  InspectAll_body_fork_2 : F(NeedsDeepCheck_2, part_in_2)
  NeedsDeepCheck_2 : D({?, 0.2}, {else, deep}, QuickCheck_2, DeepCheck_2)
  QuickCheck_2 : a{t in [1,1]s} >-> Checked_2
  Checked_2 : M(x1, x2) >-> Grade_join_2
  Grade_join_2 : J(x1, x2) >-> Grade_2
  Grade_2 : a >-> grade_out_2
  grade_out_2 : a >-> InspectAll_body_end_2
  InspectAll_body_end_2 : (.)
  DeepCheck_2 : a{t in [3,3]s} >-> Checked_2
  part_in_2 : a >-> Grade_join_2

InspectAll_body (module InspectAll_body_3)
  Initial_3 : i >-> InspectAll_body_fork_3
  InspectAll_body_fork_3 : F(NeedsDeepCheck_3, part_in_3)
  NeedsDeepCheck_3 : D({?, 0.2}, {else, deep}, QuickCheck_3, DeepCheck_3)
  QuickCheck_3 : a{t in [1,1]s} >-> Checked_3
  Checked_3 : M(x1, x2) >-> Grade_join_3
  Grade_join_3 : J(x1, x2) >-> Grade_3
  Grade_3 : a >-> grade_out_3
  grade_out_3 : a >-> InspectAll_body_end_3
  InspectAll_body_end_3 : (.)
  DeepCheck_3 : a{t in [3,3]s} >-> Checked_3
  part_in_3 : a >-> Grade_join_3
