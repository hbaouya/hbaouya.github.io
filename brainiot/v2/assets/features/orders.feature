Feature: Accepting orders
  An order is accepted (BIP port receive) only by an IDLE robot at its home position,
  never at the end of a mission on a cart parking cell.

  Scenario: three robots accept orders only at their home position
    Given a reference warehouse with 3 robots
    When the simulation runs to the end
    Then the outcome is COMPLETED
    And orders are accepted only by a robot at its home position
    And every robot is back home

  Scenario: an order for a product that no shelf holds is rejected before generation
    Given a reference warehouse with 2 robots
    And order ord1 asks for 2 units of unobtainium to area DROP-N
    When the BIP model is generated
    Then the scenario is rejected with a message containing "is on no shelf"

  Scenario: an order for an unknown drop area is rejected before generation
    Given a reference warehouse with 2 robots
    And order ord1 asks for 2 units of nuts to area NOWHERE
    When the BIP model is generated
    Then the scenario is rejected with a message containing "unknown drop area"
