RetryProtocol (module RetryProtocol)
  Start : i >-> Again
  Again : M(x1, x2) >-> Attempt
  Attempt : Ex(Attempt_body, Delivered, Again)
  Delivered : (.)

Attempt_body (module Attempt_body)
  Initial : i >-> Transmit
  Transmit : a{t in [0.001,0.003]s} >-> Channel
  Channel : D({?, 0.1}, {else, lost}, Attempt_exit, NoAnswer)
  Attempt_exit : (.)
  NoAnswer : a{t in [0.01,inf]s} >-> Lost
  Lost : (x)
  Timeout : a{t in [0.005,0.005]s}
