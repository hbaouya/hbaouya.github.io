Feature: Detecting blocked executions
  The generated BIP model is edited by hand: no drop area accepts a robot.
  A loaded robot can therefore never deliver.

  Scenario: a single robot: deadlock, explained
    Given a reference warehouse with 1 robots
    And the drop areas accept no robot in the BIP model
    When the simulation runs to the end
    Then the outcome is DEADLOCK
    And the stall report mentions "rb1 in [LOADED]"

  Scenario: two robots: BIP still acts but nothing progresses (STALLED)
    Given a reference warehouse with 2 robots
    And the drop areas accept no robot in the BIP model
    And the stall timeout is 600 seconds
    When the simulation runs to the end
    Then the outcome is STALLED
    And the stall report mentions "no order, cart or stock change"
