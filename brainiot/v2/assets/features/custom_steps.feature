Feature: Steps written by students
  The steps of this file are defined in features/steps/CustomSteps.java, a Java class
  of the project. It is compiled and loaded each time the scenarios are validated.

  Scenario: every robot keeps some battery and visits a charger at most a few times
    Given a reference warehouse with 2 robots
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And every robot ends with at least 20 % battery
    And robot rb1 charged at most 5 times
    And robot rb2 completed at least 1 mission
