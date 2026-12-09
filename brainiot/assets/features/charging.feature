Feature: Charging decided by BIP
  The BIP transition "receive" requires battery >= minBat: a robot that is too low
  goes to charge first. During a move, BATTERY_LOW interrupts the mission,
  BIP reserves a charger, then the interrupted leg is resumed.

  Scenario: a robot at 45 % charges before accepting its first order
    Given a reference warehouse with 2 robots
    And robot rb1 has a battery of 45 %
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And robot rb1 reaches place CHARGING before place ORDERED
    And robot rb1 charges at least 1 time
    And every order is done

  Scenario: a battery that drops on the way interrupts the mission, which resumes after charging
    Given a reference warehouse with 2 robots
    And robot rb1 has a battery of 62 %
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And robot rb1 reaches place ORDERED before place LOW_BATTERY
    And robot rb1 charges at least 1 time
    And every order is done
    And no safety violation is observed
