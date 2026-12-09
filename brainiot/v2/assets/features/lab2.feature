# Lab 2 - Write your own steps in Java
# The steps of this file are not built in: they are defined in features/steps/LabSteps.java.

Feature: Lab 2 - steps written by the students

  Scenario: the work is shared between the robots
    Given a reference warehouse with 4 robots
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And every robot delivered at least 1 unit
    And no robot delivered more than 50 % of the units

  Scenario: robots stop in front of the doors before crossing them
    Given a reference warehouse with 2 robots
    When the simulation runs to the end
    Then robot rb1 stopped in front of a door at least 2 times

  Scenario: progress after a fixed time
    Given a reference warehouse with 2 robots
    When the simulation runs for 120 simulated seconds
    Then the outcome is RUNNING
    And at most 2 orders are DONE
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And at least 4 orders are DONE
