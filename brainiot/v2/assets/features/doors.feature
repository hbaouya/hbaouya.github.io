Feature: Mutual exclusion on doors and carts
  A door is requested (DoorRequest), opened, granted to a single robot (CROSSING),
  then closed after the crossing. The check runs on every simulation tick
  and on the trace of BIP interactions.

  Scenario: four robots cross the doors without ever sharing them
    Given a reference warehouse with 4 robots
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And at least 4 door crossings happened
    And no door is ever granted to two robots at the same time
    And no safety violation is observed

  Scenario: shared carts stay under mutual exclusion
    Given a reference warehouse with 4 robots, 2 carts and 6 orders
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And every order is done
    And no safety violation is observed
    And the BIP inventory equals the physical stock
